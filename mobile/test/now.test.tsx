import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  enableNetworkProviderAsync,
  getCurrentPositionAsync,
  getProviderStatusAsync,
  requestForegroundPermissionsAsync,
} from "expo-location";
import { getLocales } from "expo-localization";
import { router } from "expo-router";
import { act, cleanup, fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { Dimensions, Linking, Share, StyleSheet } from "react-native";
import { distanceKm } from "../../src/core/geo.ts";
import type { Earthquake } from "../../src/core/earthquake.ts";
import type { Dot } from "../../src/features/plots/plot.ts";
import { MYANMAR } from "../../src/regions/myanmar/region.ts";
import { wordsFor } from "../../src/words/words.ts";
import { layoutTime } from "../src/plots/time-layout.ts";
import { layoutAround, layoutMap, OVERLAP } from "../src/now/map-layout.ts";
import { pathsOf } from "../src/plots/dots.tsx";

jest.mock("expo-location", () => ({
  Accuracy: { Low: 2, High: 4 },
  getProviderStatusAsync: jest.fn(async () => ({ locationServicesEnabled: true, networkAvailable: true })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getLastKnownPositionAsync: jest.fn(async () => null),
  getCurrentPositionAsync: jest.fn(),
  enableNetworkProviderAsync: jest.fn(),
}));
jest.mock("expo-localization", () => ({ getLocales: jest.fn(() => [{ languageCode: "en" }]) }));

const DAY = 86_400;
const quake = (id: string, mag: number, ago: number, [x, y, depth]: number[], place: string, felt = 0) => ({
  id,
  properties: { mag, time: Date.now() - ago * 1000, place, felt },
  geometry: { coordinates: [x, y, depth] },
});
const quiet = () => [
  quake("quiet_1", 4.4, 2.3 * DAY, [95.62, 16.95, 10], "16 km S of Nyaungdon, Burma (Myanmar)", 3),
  quake("quiet_2", 4.9, 9.3 * DAY, [94.9, 24.1, 107], "40 km E of Wangjing, India"),
];
const strong = () => [quake("strong_1", 7.7, 500, [95.92, 22, 10], "Burma (Myanmar)", 1200), ...quiet()];

/** Opens the whole app with this answer from USGS, or none. */
async function open(answer: (() => object[]) | null, initialUrl = "/") {
  globalThis.fetch = jest.fn(async (url: string) => {
    if (!answer) return new Response(null, { status: 503 });
    if (url.includes("eventid=first_id")) return Response.json(answer()[0]);
    if (url.includes("eventid=")) return new Response(null, { status: 404 });
    return Response.json({ features: answer() });
  }) as unknown as typeof fetch;
  // Two minutes after the test before, so that USGS is asked again.
  jest.useFakeTimers();
  jest.setSystemTime((time += 120_000));
  await renderRouter("./src/app", { initialUrl });
}

let time = Date.now();
beforeEach(async () => {
  // The shared code writes down why USGS did not answer.
  jest.spyOn(console, "error").mockImplementation(() => {});
  await AsyncStorage.clear();
  await AsyncStorage.setItem("settings", JSON.stringify({ region: "myanmar" }));
});
afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
});

it("says what, where and when, and then how far", async () => {
  await open(quiet);
  expect(await screen.findByRole("header", { name: "Magnitude 4.4, 16 km south of Nyaungdon" })).toBeOnTheScreen();
  expect(screen.getByText(/^The latest earthquake was 2 days ago/)).toBeOnTheScreen();
  expect(screen.getByText(/^Checked with USGS/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Your city: Choose" }));
  await fireEvent.press(await screen.findByRole("radio", { name: "Yangon" }));
  expect(await screen.findAllByText(/^\d+ km from Yangon$/)).not.toHaveLength(0);
  expect(await AsyncStorage.getItem("settings")).toContain("Yangon");
});

it("keeps a strong earthquake in the headline", async () => {
  await open(strong);
  expect(await screen.findByRole("header", { name: "Magnitude 7.7 near Mandalay" })).toBeOnTheScreen();
  expect(screen.getByText(/^8 minutes ago/)).toBeOnTheScreen();
  // For the next time, when there may be no connection.
  expect(await AsyncStorage.getItem("last-list")).toContain("strong_1");
  await fireEvent.press(screen.getByRole("link", { name: "What to do now" }));
  expect(await screen.findByRole("header", { name: "Drop. Cover. Hold on." })).toBeOnTheScreen();
});

it("shows the saved list with its date when USGS does not answer", async () => {
  await open(null);
  expect(await screen.findByText("Live data is not available")).toBeOnTheScreen();
  expect(screen.getByText(/^USGS cannot be reached. This list was saved on/)).toBeOnTheScreen();
  expect(screen.queryByText(/^Checked with USGS/)).toBeNull();
});

it("changes the language, and remembers it", async () => {
  await open(quiet);
  await fireEvent.press(await screen.findByRole("button", { name: "မြန်မာ" }));
  expect(await screen.findByRole("tab", { name: "အနီးအနား" })).toBeOnTheScreen();
  expect(await AsyncStorage.getItem("settings")).toContain('"my"');
  // No English digits are left.
  expect(screen.queryAllByText(/[0-9]/)).toHaveLength(0);
});

it("starts in Burmese on a Burmese phone", async () => {
  jest.mocked(getLocales).mockReturnValueOnce([{ languageCode: "my" } as never]);
  await open(quiet);
  expect(await screen.findByRole("button", { name: "English" })).toBeOnTheScreen();
});

it("shows another period, and steps to the earthquake before", async () => {
  await open(quiet);
  expect(await screen.findByRole("header", { name: "Magnitude 4.4, 16 km south of Nyaungdon" })).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Later" })).toBeDisabled();
  await fireEvent.press(screen.getByRole("radio", { name: "Since 1900" }));
  expect(screen.getByRole("header", { name: /^3,\d+ earthquakes since 1900$/ })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Earlier" }));
  expect(screen.getByRole("header", { name: "Magnitude 4.9, 40 km east of Wangjing, India" })).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Later" })).toBeEnabled();
});

it("selects the earthquake that is touched on the map", async () => {
  await open(quiet);
  const map = await screen.findByRole("image", { name: /^Map of Myanmar with its earthquakes/ });
  const { width } = StyleSheet.flatten(map.props.style);
  const { height } = Dimensions.get("window");
  const { at } = layoutMap({ region: MYANMAR, quakes: [], city: null, width, height, top: 0 });
  const { x, y } = at({ longitude: 94.9, latitude: 24.1 });
  await fireEvent(map, "responderRelease", { nativeEvent: { locationX: x + 1, locationY: y } });
  expect(screen.getByRole("header", { name: /^Magnitude 4.9, 40 km east/ })).toBeOnTheScreen();
});

it("sorts the table, and shows a touched row on the map", async () => {
  await open(quiet);
  await fireEvent.press(await screen.findByRole("radio", { name: "Since 1900" }));
  const rows = () => screen.getAllByRole("button", { name: /^Magnitude \d/ });
  const labels = () => rows().map(({ props }) => String(props.accessibilityLabel));
  expect(rows()).toHaveLength(12);
  expect(labels()[0]).toMatch(/^Magnitude 4\.4/);
  await fireEvent.press(screen.getByRole("button", { name: "Size. Sort" }));
  expect(screen.getByRole("header", { name: "Strongest since 1900" })).toBeOnTheScreen();
  const sizes = labels().map((label) => Number(/\d\.\d/.exec(label)![0]));
  expect(sizes[0]).toBeGreaterThan(7.5);
  expect(sizes).toEqual(sizes.toSorted((a, b) => b - a));
  const strongest = labels()[0]!.split(". ")[0]!;
  await fireEvent.press(rows()[0]!);
  expect(screen.getByRole("header", { name: strongest })).toBeOnTheScreen();
  const depths = () => labels().map((label) => Number(/([\d.]+) km deep/.exec(label)![1]));
  await fireEvent.press(screen.getByRole("button", { name: "Depth. Sort" }));
  expect(depths()).toEqual(depths().toSorted((a, b) => a - b));
  await fireEvent.press(screen.getByRole("button", { name: "Depth. Sort" }));
  expect(depths()[0]).toBeGreaterThan(100);
});

it("keeps the whole country between the header and the sheet", () => {
  for (const [width, height] of [
    [320, 568],
    [411, 914],
    [914, 411],
  ] as const) {
    const { size, at } = layoutMap({ region: MYANMAR, quakes: [], city: null, width, height, top: 24 });
    const { north, south, west, east } = MYANMAR.map;
    const [first, last] = [at({ longitude: west, latitude: north }), at({ longitude: east, latitude: south })];
    expect(first.x).toBeGreaterThanOrEqual(20);
    expect(last.x).toBeLessThanOrEqual(width - 20);
    expect(first.y).toBeGreaterThanOrEqual(84);
    expect(last.y).toBeLessThanOrEqual(size.height - 28);
  }
});

const intro = () => screen.queryByTestId("intro", { includeHiddenElements: true });
it("plays the intro once the list is there, and then takes it away", async () => {
  await open(quiet);
  await screen.findByRole("header", { name: /^Magnitude 4.4/ });
  expect(intro()).not.toBeNull();
  // The dot flies after the shock.
  await act(() => jest.advanceTimersByTimeAsync(800));
  await act(() => jest.advanceTimersByTimeAsync(1100));
  expect(intro()).toBeNull();
});

it("skips the intro with a touch, and leaves it out on other pages", async () => {
  await open(quiet);
  await screen.findByRole("header", { name: /^Magnitude 4.4/ });
  await fireEvent(intro()!, "responderRelease");
  expect(intro()).toBeNull();
  await cleanup();
  await open(quiet, "/history");
  await screen.findByRole("tab", { name: "History" });
  expect(intro()).toBeNull();
});

it("cuts the intro short after a strong earthquake", async () => {
  await open(strong);
  await screen.findByRole("header", { name: /^Magnitude 7.7/ });
  await act(() => jest.advanceTimersByTimeAsync(300));
  expect(intro()).toBeNull();
});

it("shows an earthquake that arrives while the app is open", async () => {
  let answer = quiet;
  await open(() => answer());
  expect(await screen.findByRole("header", { name: /^Magnitude 4.4/ })).toBeOnTheScreen();
  answer = () => [quake("new_1", 5.1, 60, [96.1, 20.5, 12], "20 km W of Taunggyi, Burma"), ...quiet()];
  await act(() => jest.advanceTimersByTimeAsync(75_000));
  expect(screen.getByRole("header", { name: "Magnitude 5.1, 20 km west of Taunggyi" })).toBeOnTheScreen();
});

it("opens the page of an earthquake, and goes back", async () => {
  await open(strong);
  await fireEvent.press(await screen.findByRole("link", { name: "Open this earthquake" }));
  expect(await screen.findByRole("header", { name: "Who felt it" })).toBeOnTheScreen();
  expect(screen.getByText(/Myanmar time, 8 minutes ago\./)).toBeOnTheScreen();
  expect(screen.getByRole("link", { name: "Tell USGS if you felt it" })).toBeOnTheScreen();
  const share = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction", activityType: undefined });
  await fireEvent.press(screen.getByRole("button", { name: "Share" }));
  expect(share.mock.calls[0]![0]).toEqual({
    message: "Magnitude 7.7 near Mandalay\nhttps://quakesbycountry.vercel.app/earthquake/strong_1",
  });
  await fireEvent.press(screen.getByRole("button", { name: "Back" }));
  expect(await screen.findByRole("tab", { name: "Now" })).toBeOnTheScreen();
});

it("shows what followed the earthquake of 2025, and links to it from what followed", async () => {
  await open(quiet, "/earthquake/us7000pn9s");
  expect(await screen.findByRole("header", { name: /^At least \d+ followed in 30 days$/ })).toBeOnTheScreen();
  expect(screen.getByRole("image", { name: /^A cut through the ground/ })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("radio", { name: "Since 1900" }));
  expect(screen.getByRole("header", { name: /earthquakes here since 1900$/ })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("radio", { name: "What followed" }));
  expect(screen.getByRole("header", { name: "Strongest that followed" })).toBeOnTheScreen();
  // The first row is the strongest that followed. The page stays about its own earthquake, and leads to that one.
  await fireEvent.press(screen.getAllByRole("button", { name: /km away.* (Mar|Apr) 2025/ })[0]!);
  expect(screen.getByRole("header", { name: "Magnitude 7.7 near Mandalay" })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("link", { name: /^Magnitude 6.* 2025\. Open this earthquake$/ }));
  expect(await screen.findByRole("link", { name: "Magnitude 7.7 near Mandalay" })).toBeOnTheScreen();
});

it("finds an earthquake that got a new id", async () => {
  await open(quiet, "/earthquake/first_id");
  expect(await screen.findByRole("header", { name: "Magnitude 4.4, 16 km south of Nyaungdon" })).toBeOnTheScreen();
});

it("says so when an earthquake is not in the list", async () => {
  await open(quiet, "/earthquake/nothing_here");
  expect(await screen.findByRole("header", { name: "This earthquake is not in the list" })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("link", { name: "See the latest earthquakes" }));
  expect(await screen.findByRole("tab", { name: "Now" })).toBeOnTheScreen();
});

it("draws every dot once, large ones first", () => {
  const dots = Array.from({ length: 2500 }, (_, i) => ({ x: i, y: 5, r: 2, kind: "deep" }) as Dot);
  const paths = pathsOf(dots);
  expect(paths).toHaveLength(12);
  expect(paths.map(({ d }) => d.split("M").length - 1).reduce((a, b) => a + b)).toBe(2500);
  expect(paths[0]!.d).toMatch(/^M-2\.0 5\.0a2\.0 /);
});

it("moves between the screens with the bar", async () => {
  await open(quiet);
  const near = await screen.findByRole("tab", { name: "Near me" });
  expect(screen.getByRole("tab", { name: "Now" })).toBeSelected();
  await fireEvent.press(near);
  expect(await screen.findByRole("header", { name: "How close was it?" })).toBeOnTheScreen();
  expect(screen.getByRole("tab", { name: "Near me" })).toBeSelected();
});

const isAt = (latitude: number, longitude: number, accuracy = 1500) =>
  jest.mocked(getCurrentPositionAsync).mockResolvedValueOnce({ coords: { latitude, longitude, accuracy } } as never);

it("says how close the latest earthquake was to a town, also a small one", async () => {
  await open(quiet, "/near");
  await fireEvent.press(await screen.findByRole("button", { name: "Town: Choose" }));
  await fireEvent.changeText(await screen.findByPlaceholderText("For example Kyaukse"), "zzz");
  expect(screen.getByText("No town with this name. Try a larger one nearby.")).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByPlaceholderText("For example Kyaukse"), "nyaungd");
  await fireEvent.press(screen.getByRole("radio", { name: "Nyaungdon" }));
  expect(
    await screen.findByRole("header", { name: /^The latest earthquake near Nyaungdon was \d+ km away$/ }),
  ).toBeOnTheScreen();
  // It is also "Your city" on the other screens.
  expect(await AsyncStorage.getItem("settings")).toContain("Nyaungdon");

  const count = () => Number(/^\d+/.exec(screen.getByText(/^\d+ earthquakes? within/).props.children)![0]);
  const before = count();
  await fireEvent.press(screen.getByRole("radio", { name: "200" }));
  expect(count()).toBeGreaterThan(before);
  await fireEvent.press(screen.getByRole("button", { name: "Distance. Sort" }));
  const rows = screen.getAllByRole("button", { name: /km away/ });
  const far = rows.map(({ props }) => {
    return Number(/(\d+) km away/.exec(props.accessibilityLabel)![1]);
  });
  expect(far).toEqual(far.toSorted((a, b) => a - b));
  // A row shows its earthquake at the top, and a new town begins with its latest one again.
  await fireEvent.press(rows.at(-1)!);
  expect(screen.queryByRole("header", { name: /^The latest earthquake near/ })).toBeNull();
  expect(screen.getByRole("header", { name: /^Magnitude/ })).toBeOnTheScreen();
});

it("draws everything within the distance inside the circle", () => {
  const place = { name: "Mandalay", latitude: 21.97, longitude: 96.08 };
  for (const [width, height] of [
    [360, 640],
    [411, 914],
    [900, 412],
  ] as const) {
    for (const within of [50, 200]) {
      const { at, circle, size } = layoutAround({
        region: MYANMAR,
        quakes: [],
        place,
        city: place,
        within,
        width,
        height,
        top: 24,
      });
      const { x, y, r } = circle!;
      expect(at(place)).toEqual({ x, y });
      expect(x - r).toBeGreaterThanOrEqual(0);
      expect(y + r).toBeLessThan(size.height - OVERLAP);
      for (const [north, east] of [
        [1, 0],
        [0, 1],
        [-0.7, 0.7],
      ] as const) {
        const point = { latitude: 21.97 + north * 0.4, longitude: 96.08 + east * 0.4 };
        const { x: px, y: py } = at(point);
        // As far on the screen as on the ground, within 2 percent.
        expect(Math.abs((Math.hypot(px - x, py - y) / r) * within - distanceKm(place, point))).toBeLessThan(1);
      }
    }
  }
});

it("uses the location only when asked, and does not save it", async () => {
  await open(quiet, "/near");
  const button = await screen.findByRole("button", { name: "Use my location" });
  expect(requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  isAt(16.95, 95.62);
  await fireEvent.press(button);
  expect(
    await screen.findByRole("header", { name: /^The latest earthquake near you was 0 km away$/ }),
  ).toBeOnTheScreen();
  expect((await AsyncStorage.getItem("settings")) ?? "").not.toContain("16.95");
  isAt(16.95, 95.62, 30_000);
  await fireEvent.press(screen.getByRole("button", { name: "Use my location" }));
  expect(await screen.findByText("Your location is only known to about 30 km")).toBeOnTheScreen();
  expect(getCurrentPositionAsync).toHaveBeenLastCalledWith(expect.objectContaining({ accuracy: 2 }));
  isAt(51.5, 0);
  await fireEvent.press(screen.getByRole("button", { name: "Use my location" }));
  expect(await screen.findByText("You seem to be far from Myanmar")).toBeOnTheScreen();
});

it("opens the settings when the location is refused", async () => {
  const settings = jest.spyOn(Linking, "openSettings").mockResolvedValue();
  jest.mocked(requestForegroundPermissionsAsync).mockResolvedValueOnce({ granted: false } as never);
  await open(quiet, "/near");
  await fireEvent.press(await screen.findByRole("button", { name: "Use my location" }));
  expect(await screen.findByText("Your location is not available")).toBeOnTheScreen();
  expect(screen.getByText(/^This app may not use it/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("link", { name: "Open settings" }));
  expect(settings).toHaveBeenCalledTimes(1);
});

it.each([
  ["location", { locationServicesEnabled: false, networkAvailable: false }],
  ["Location Accuracy", { locationServicesEnabled: true, networkAvailable: false }],
])("offers to switch on %s, and then finds the place", async (_, status) => {
  jest.mocked(getProviderStatusAsync).mockResolvedValueOnce(status as never);
  await open(quiet, "/near");
  await fireEvent.press(await screen.findByRole("button", { name: "Use my location" }));
  const button = await screen.findByRole("button", { name: "Turn on location" });
  jest.mocked(enableNetworkProviderAsync).mockRejectedValueOnce(new Error("The reader said no"));
  await fireEvent.press(button);
  expect(screen.getByText(/is switched off/)).toBeOnTheScreen();
  jest.mocked(enableNetworkProviderAsync).mockResolvedValueOnce();
  isAt(16.95, 95.62);
  await fireEvent.press(button);
  expect(await screen.findByRole("header", { name: /near you was 0 km away$/ })).toBeOnTheScreen();
});

it("says so when the phone finds nothing", async () => {
  await open(quiet, "/near");
  const button = await screen.findByRole("button", { name: "Use my location" });
  jest.mocked(getCurrentPositionAsync).mockRejectedValueOnce(new Error("Current location is unavailable"));
  await fireEvent.press(button);
  expect(await screen.findByText(/^The phone could not find it/)).toBeOnTheScreen();
  // No answer at all.
  jest.mocked(getCurrentPositionAsync).mockImplementationOnce(() => new Promise(() => {}));
  await fireEvent.press(button);
  expect(screen.queryByText(/^The phone could not find it/)).toBeNull();
  await act(() => jest.advanceTimersByTimeAsync(21_000));
  expect(screen.getByText(/^The phone could not find it/)).toBeOnTheScreen();
});

it("puts later earthquakes to the right and stronger ones higher on the timeline", () => {
  const at = (id: string, magnitude: number, year: number) =>
    ({ id, magnitude, time: Date.UTC(year, 5) / 1000, depth: 10 }) as Earthquake;
  const quakes = [at("new", 4.2, 2020), at("strong", 7.9, 1950), at("old", 5, 1905)];
  const range = { start: Date.UTC(1900, 0) / 1000, end: Date.UTC(2026, 0) / 1000 };
  const size = { width: 300, height: 220 };
  const { place, dots, ticks, magnitudes, floor } = layoutTime({ quakes, range, size, t: wordsFor("en", MYANMAR) });
  const [late, strongest, early] = quakes.map(place);
  expect(early!.x).toBeLessThan(strongest!.x);
  expect(strongest!.x).toBeLessThan(late!.x);
  expect(strongest!.y).toBeLessThan(early!.y);
  expect(early!.y).toBeLessThan(late!.y);
  expect(magnitudes.map(({ value }) => value)).toEqual([4, 5, 6, 7, 8]);
  expect(ticks.length).toBeGreaterThan(2);
  for (const { x, y, r } of dots) {
    expect(x - r).toBeGreaterThan(0);
    expect(x + r).toBeLessThan(size.width);
    expect(y - r).toBeGreaterThan(0);
    expect(y).toBeLessThan(floor);
  }
});

it("filters all earthquakes since 1900", async () => {
  await open(quiet, "/history");
  expect(await screen.findByText(/^50 of 3,\d+ shown$/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Show 50 more" }));
  expect(screen.getByText(/^100 of 3,/)).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("button", { name: "Magnitude: Any" }));
  await fireEvent.press(await screen.findByRole("radio", { name: "7 or more" }));
  await fireEvent.press(screen.getByRole("button", { name: /^To: 20/ }));
  await fireEvent.press(await screen.findByRole("radio", { name: "1950" }));
  const strongOnes = screen.getAllByRole("button", { name: /^Magnitude [78]/ });
  expect(strongOnes.length).toBeGreaterThan(3);
  for (const { props } of strongOnes) expect(props.accessibilityLabel).toMatch(/^Magnitude [78]\..* 19[0-5]\d(\.|$)/);

  // A row puts its earthquake at the top, and another filter brings back the number.
  await fireEvent.press(strongOnes[1]!);
  expect(screen.getByRole("header", { name: /^Magnitude [78]\./ })).toBeOnTheScreen();
  expect(screen.getByRole("link", { name: "Open this earthquake" })).toBeOnTheScreen();

  // An end before the beginning moves the beginning.
  await fireEvent.press(screen.getByRole("button", { name: "From: 1900" }));
  await fireEvent.press(await screen.findByRole("radio", { name: "2024" }));
  expect(screen.getByRole("button", { name: "To: 2024" })).toBeOnTheScreen();
  expect(screen.getByText("Nothing in the list fits these filters")).toBeOnTheScreen();
  expect(screen.queryByRole("header", { name: /^Magnitude [78]\./ })).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Clear filters" }));
  expect(screen.getByText(/^50 of 3,\d+ shown$/)).toBeOnTheScreen();
});

it("goes from Now to all earthquakes", async () => {
  await open(quiet);
  await fireEvent.press(await screen.findByRole("link", { name: "Search all earthquakes since 1900" }));
  expect(await screen.findByText(/^50 of 3,\d+ shown$/)).toBeOnTheScreen();
});

it("goes from an earthquake to all near it, and back", async () => {
  await open(quiet, "/earthquake/us7000pn9s");
  await fireEvent.press(await screen.findByRole("link", { name: /^All earthquakes near / }));
  expect(await screen.findByRole("button", { name: /^Near: (?!Any)/ })).toBeOnTheScreen();
  expect(screen.getByRole("header", { name: "The list grew, not the earthquakes" })).toBeOnTheScreen();
  await act(() => router.back());
  expect(await screen.findByRole("header", { name: "Magnitude 7.7 near Mandalay" })).toBeOnTheScreen();
});
