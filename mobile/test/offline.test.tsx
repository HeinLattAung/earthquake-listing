import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { cleanup, fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { Linking } from "react-native";
import { englishSafety } from "../../src/words/safety.ts";
import { ICONS } from "../src/safety/icons.ts";

jest.mock("expo-localization", () => ({ getLocales: jest.fn(() => [{ languageCode: "en" }]) }));

const noConnection = () => {
  globalThis.fetch = jest.fn(async () => {
    throw new TypeError("Network request failed");
  }) as unknown as typeof fetch;
};
beforeEach(async () => {
  await AsyncStorage.setItem("settings", JSON.stringify({ region: "myanmar" }));
  jest.spyOn(console, "error").mockImplementation(() => {});
  noConnection();
});
afterEach(async () => {
  await cleanup();
  jest.restoreAllMocks();
});

it("says what to do, without a connection", async () => {
  await renderRouter("./src/app", { initialUrl: "/safety" });
  expect(await screen.findByRole("header", { name: "Drop. Cover. Hold on." })).toBeOnTheScreen();
  expect(screen.getByRole("tab", { name: "What to do" })).toBeSelected();
  for (const name of ["Somewhere else?", "When it stops", "Before the next one"])
    expect(screen.getByRole("header", { name })).toBeOnTheScreen();
  const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  await fireEvent.press(screen.getByRole("link", { name: "Red Cross (IFRC)" }));
  expect(openURL).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/www\.ifrc\.org\//));
});

it("has an icon for every piece of advice", () => {
  for (const name of ["places", "after", "before"] as const)
    expect(ICONS[name]).toHaveLength(englishSafety.parts[name].advice.length);
});

it("does not show Burmese advice that nobody has checked", async () => {
  jest.mocked(getLocales).mockReturnValueOnce([{ languageCode: "my" }] as never);
  await renderRouter("./src/app", { initialUrl: "/safety" });
  expect(await screen.findByRole("header", { name: "Drop. Cover. Hold on." })).toBeOnTheScreen();
  const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  await fireEvent.press(screen.getByRole("link", { name: /^UNICEF ၏/ }));
  expect(openURL).toHaveBeenCalledWith(expect.stringContaining("unicef.org/myanmar/my/"));
});

it("opens with the list that came with the app when the kept one cannot be read", async () => {
  await AsyncStorage.setItem("last-list", "{broken");
  await renderRouter("./src/app", { initialUrl: "/" });
  expect(await screen.findByText("Live data is not available")).toBeOnTheScreen();
});

it("opens with the last list, and says when it was saved", async () => {
  const asOf = Date.UTC(2030, 0, 2, 3, 30) / 1000;
  // Two hours later. The app would otherwise remember for ten seconds that USGS did not answer.
  jest.spyOn(Date, "now").mockReturnValue((asOf + 7200) * 1000);
  const row = ["kept", 5.5, asOf - 3600, 95.62, 16.95, 10, "16 km south of Nyaungdon", 3, 1, 0];
  await AsyncStorage.setItem("last-list", JSON.stringify({ region: "myanmar", asOf, rows: [row] }));
  await renderRouter("./src/app", { initialUrl: "/" });
  expect(await screen.findByRole("header", { name: "Magnitude 5.5, 16 km south of Nyaungdon" })).toBeOnTheScreen();
  expect(screen.getByText(/This list was saved on 2 January 2030 at 10:00/)).toBeOnTheScreen();
  expect(screen.queryByText(/^Checked with USGS/)).toBeNull();
});
