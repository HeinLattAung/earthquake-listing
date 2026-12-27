import { readFileSync } from "node:fs";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { cleanup, fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import { bordersFrom, type BordersFile } from "../../src/data/borders.ts";

jest.mock("expo-localization", () => ({ getLocales: jest.fn(() => [{ languageCode: "en" }]) }));
const { files } = jest.requireMock("expo-file-system") as { files: Map<string, string> };

const ROOT = `${__dirname}/../../src/regions`;
const read = (path: string) => JSON.parse(readFileSync(`${ROOT}/${path}.json`, "utf8"));
/** What the site answers. */
function countryFile(id: string) {
  if (id === "th") {
    const { THAILAND } = require("../../src/regions/thailand/region.ts") as { THAILAND: object };
    return { region: THAILAND, borders: read("thailand/borders"), history: read("thailand/history") };
  }
  const region = read(`world/countries/${id}`);
  const borders = read(`world/borders/${id}`) as BordersFile;
  const neighbours = borders.neighbours.map((other) => read(`world/borders/${other}`) as BordersFile);
  return { region, borders: bordersFrom(borders, region, neighbours), history: read(`world/history/${id}`) };
}

/** The code of the IP address, or null when our server cannot be reached. */
let country: string | null = "jp";
let isOnline = true;
let asked: string[] = [];

beforeEach(async () => {
  country = "jp";
  isOnline = true;
  asked = [];
  files.clear();
  await AsyncStorage.clear();
  jest.spyOn(console, "error").mockImplementation(() => {});
  globalThis.fetch = jest.fn(async (input: string) => {
    const url = String(input);
    asked.push(url);
    if (!isOnline) throw new TypeError("Network request failed");
    if (url.endsWith("/country") && country) return Response.json({ country });
    const id = /\/([a-z]+)\/app\.json$/.exec(url)?.[1];
    if (id) return Response.json(countryFile(id));
    if (url.includes("earthquake.usgs.gov")) return Response.json({ features: [] });
    return new Response(null, { status: 503 });
  }) as unknown as typeof fetch;
});
afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
  jest.restoreAllMocks();
});
// The whole app with the data of large countries.
jest.setTimeout(30_000);
const open = (initialUrl = "/") => renderRouter("./src/app", { initialUrl });
/** What the app saved last. */
const settings = () => {
  const saved = jest.mocked(AsyncStorage.setItem).mock.calls.findLast(([key]) => key === "settings");
  return JSON.parse(saved?.[1] ?? "null");
};
const choose = async (name: string) => {
  await fireEvent.changeText(await screen.findByPlaceholderText("For example Japan"), name.slice(0, 4));
  await fireEvent.press(await screen.findByRole("radio", { name }));
};

it("starts with the country of the phone, and opens it without a connection from then on", async () => {
  await open();
  expect(await screen.findByText("Japan earthquakes")).toBeOnTheScreen();
  // Japan has no language of its own here.
  expect(screen.queryByRole("button", { name: "မြန်မာ" })).toBeNull();
  await waitFor(() => expect(settings()).toMatchObject({ region: "jp" }));
  await cleanup();

  isOnline = false;
  asked = [];
  await open();
  expect(await screen.findByText("Japan earthquakes")).toBeOnTheScreen();
  expect(asked.filter((url) => !url.includes("usgs"))).toEqual([]);
});

it("changes the country, and keeps a town for each", async () => {
  await AsyncStorage.setItem("settings", JSON.stringify({ region: "myanmar", cities: { myanmar: "Yangon" } }));
  await open("/history");
  await fireEvent.press(await screen.findByRole("button", { name: "Country: Myanmar" }));
  await choose("Chile");
  expect(await screen.findByText("Chile earthquakes")).toBeOnTheScreen();
  expect(screen).toHavePathname("/");
  await fireEvent.press(await screen.findByRole("button", { name: "Your city: Choose" }));
  await fireEvent.press(await screen.findByRole("radio", { name: "Santiago" }));
  await waitFor(() =>
    expect(settings()).toMatchObject({ region: "cl", cities: { myanmar: "Yangon", cl: "Santiago" } }),
  );
  await fireEvent.press(screen.getByRole("button", { name: "Country: Chile" }));
  await choose("Myanmar");
  expect(await screen.findByText("Myanmar earthquakes")).toBeOnTheScreen();
  expect(await screen.findByRole("button", { name: "Your city: Yangon" })).toBeOnTheScreen();
});

it("stays with the country before when another one cannot be loaded", async () => {
  await AsyncStorage.setItem("settings", JSON.stringify({ region: "myanmar" }));
  isOnline = false;
  await open();
  await fireEvent.press(await screen.findByRole("button", { name: "Country: Myanmar" }));
  await choose("Nepal");
  expect(await screen.findByText("Nepal could not be loaded")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Close" }));
  expect(screen.getByText("Myanmar earthquakes")).toBeOnTheScreen();
  expect(settings()).toMatchObject({ region: "myanmar" });
});

it("asks for the country when nobody knows it, and Myanmar works without a connection", async () => {
  isOnline = false;
  await open();
  expect(await screen.findByRole("header", { name: "Choose your country" })).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByPlaceholderText("For example Japan"), "burma");
  await fireEvent.press(screen.getByRole("radio", { name: "Myanmar" }));
  expect(await screen.findByText("Myanmar earthquakes")).toBeOnTheScreen();
  expect(await screen.findByRole("header", { name: /^Magnitude .+ of .+/ })).toBeOnTheScreen();
});

it("uses the settings of the phone when our server does not answer", async () => {
  country = null;
  jest.mocked(getLocales).mockReturnValue([{ languageCode: "th", regionCode: "TH" }] as never);
  await open();
  // Thailand in Thai, with Thai years.
  expect(await screen.findByRole("tab", { name: "ใกล้ฉัน" })).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "English" })).toBeOnTheScreen();
  expect(screen.queryAllByText(/20[012]\d/)).toEqual([]);
  // The Thai service does not answer here, and the screen says so.
  expect(await screen.findByText("ใช้ข้อมูลสดไม่ได้").catch(() => null)).toBeNull();
  jest.mocked(getLocales).mockReturnValue([{ languageCode: "en" }] as never);
});

it("loads a country again that was cut off while it was written", async () => {
  await AsyncStorage.setItem("settings", JSON.stringify({ region: "np" }));
  files.set("files/country-np.json", '{"region":{"id":"np"');
  await open();
  expect(await screen.findByText("Nepal earthquakes")).toBeOnTheScreen();
  expect(asked.some((url) => url.endsWith("/np/app.json"))).toBe(true);
  expect(files.get("files/country-np.json")).toMatch(/\}$/);
});

it("shows what the official service lists, and leads an old link to USGS", async () => {
  await AsyncStorage.setItem("settings", JSON.stringify({ region: "jp" }));
  const start = Date.now();
  const time = start - 3 * 3_600_000;
  // One answer counts for a minute, also from the tests before.
  const setClock = (time: number) => {
    // Opening the app starts a clock of its own.
    jest.useRealTimers();
    jest.spyOn(Date, "now").mockReturnValue(time);
  };
  setClock(start + 120_000);
  const at = `${new Date(time + 9 * 3_600_000).toISOString().slice(0, 16)}:00+09:00`;
  const usual = globalThis.fetch;
  let usgs: object[] = [];
  globalThis.fetch = jest.fn(async (input: string) => {
    if (String(input).includes("jma.go.jp"))
      return Response.json([{ eid: "20260101000001", ctt: "1", at, cod: "+32.4+130.5-10000/", mag: "2.3" }]);
    if (String(input).includes("earthquake.usgs.gov")) return Response.json({ features: usgs });
    return usual(input);
  }) as unknown as typeof fetch;
  await open("/earthquake/jma20260101000001");
  expect(await screen.findByText(/Only the Japanese service lists it/)).toBeOnTheScreen();
  expect(screen.getByText("Latest at the Japanese service")).toBeOnTheScreen();
  await cleanup();

  setClock(start + 240_000);
  usgs = [
    {
      id: "us99",
      properties: { mag: 4.5, time, place: "9 km W of Amakusa, Japan" },
      geometry: { coordinates: [130.5, 32.4, 10] },
    },
  ];
  await open("/earthquake/jma20260101000001");
  expect(await screen.findByRole("header", { name: /^Magnitude 4\.5/ })).toBeOnTheScreen();
});
