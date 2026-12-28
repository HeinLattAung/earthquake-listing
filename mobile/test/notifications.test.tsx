import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { cleanup, fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import { Linking, Platform } from "react-native";

jest.mock("expo", () => ({ ...jest.requireActual("expo"), isRunningInExpoGo: () => false }));
jest.mock("expo-localization", () => ({ getLocales: () => [{ languageCode: "en" }] }));
jest.mock("expo-notifications", () => ({
  AndroidImportance: { HIGH: 4 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getDevicePushTokenAsync: jest.fn(async () => ({ type: "android", data: "phone:1" })),
  unregisterForNotificationsAsync: jest.fn(async () => {}),
  setNotificationHandler: jest.fn(),
  addNotificationReceivedListener: jest.fn(),
  scheduleNotificationAsync: jest.fn(async () => ""),
  useLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
}));

const library = jest.mocked(Notifications);
const permission = (granted: boolean, canAskAgain = true) => ({ granted, canAskAgain }) as never;
let sent: { method: string; body: unknown }[] = [];
let answer = 204;

beforeEach(async () => {
  await AsyncStorage.clear();
  await AsyncStorage.setItem("settings", JSON.stringify({ region: "myanmar" }));
  jest.replaceProperty(Platform, "OS", "android");
  jest.spyOn(console, "error").mockImplementation(() => {});
  library.getPermissionsAsync.mockResolvedValue(permission(false));
  library.requestPermissionsAsync.mockImplementation(async () => {
    library.getPermissionsAsync.mockResolvedValue(permission(true));
    return permission(true);
  });
  sent = [];
  answer = 204;
  globalThis.fetch = jest.fn(async (input: string, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/status")) return Response.json({ checkedAt: Date.now() / 1000, publicKey: "" });
    if (!url.endsWith("/subscription")) throw new TypeError("Network request failed");
    sent.push({ method: init!.method!, body: JSON.parse(init!.body as string) });
    return new Response(null, { status: answer });
  }) as unknown as typeof fetch;
});
afterEach(async () => {
  await cleanup();
  jest.restoreAllMocks();
});
const press = async (name: string) => fireEvent.press(await screen.findByRole("button", { name }));

it("turns notifications on, changes them and turns them off", async () => {
  await renderRouter("./src/app", { initialUrl: "/notifications" });
  await press("Town: Choose");
  await fireEvent.press(await screen.findByRole("radio", { name: "Mandalay" }));
  await press("Turn on notifications");
  expect(await screen.findByText("Magnitude 4 or more, within 100 km of Mandalay.")).toBeOnTheScreen();
  const mandalay = { region: "myanmar", town: "Mandalay", latitude: 21.96, longitude: 96.09 };
  const mine = { kind: "android", address: "phone:1", ...mandalay, radius: 100, magnitude: 4, lang: "en" };
  expect(sent).toEqual([{ method: "PUT", body: mine }]);

  answer = 500;
  await fireEvent.press(screen.getByRole("radio", { name: "6 or more" }));
  await press("Save changes");
  expect(await screen.findByText("Notifications could not be changed")).toBeOnTheScreen();
  expect(screen.getByText("Magnitude 4 or more, within 100 km of Mandalay.")).toBeOnTheScreen();
  answer = 204;
  await press("Save changes");
  expect(await screen.findByText("Magnitude 6 or more, within 100 km of Mandalay.")).toBeOnTheScreen();

  await press("မြန်မာ");
  await waitFor(() => expect(sent.at(-1)!.body).toEqual({ ...mine, magnitude: 6, lang: "my" }));
  await press("ပိတ်ရန်");
  await screen.findByRole("button", { name: "အသိပေးချက်များ ဖွင့်ရန်" });
  expect(sent.at(-1)).toEqual({ method: "DELETE", body: { address: "phone:1" } });
  expect(library.unregisterForNotificationsAsync).toHaveBeenCalled();
});

it("leads to the settings when notifications are blocked", async () => {
  library.getPermissionsAsync.mockResolvedValue(permission(false, false));
  await renderRouter("./src/app", { initialUrl: "/notifications" });
  expect(await screen.findByRole("link", { name: "Open settings" })).toBeOnTheScreen();
  expect(screen.queryByRole("button", { name: "Turn on notifications" })).toBeNull();
});

it("shows a message that arrives while the app is open, once", async () => {
  jest.isolateModules(() => void require("../src/alerts/message-taps.tsx"));
  const receive = library.addNotificationReceivedListener.mock.calls.at(-1)![0];
  const content = {
    title: "Magnitude 5.0",
    body: "Near Mandalay",
    data: { path: "/earthquake/us1" },
    sound: "default",
  };
  const arrive = (trigger: object) => receive({ request: { identifier: "us1", content, trigger } } as never);
  arrive({ type: "push" });
  // What the app shows itself arrives here too.
  arrive({ type: "channel", channelId: "earthquakes" });
  expect(library.scheduleNotificationAsync.mock.calls).toEqual([
    [
      {
        identifier: "us1",
        content: { title: "Magnitude 5.0", body: "Near Mandalay", data: { path: "/earthquake/us1" } },
        trigger: { channelId: "earthquakes" },
      },
    ],
  ]);
});

it("opens the earthquake of a touched notification, and nothing else", async () => {
  const touched = (path: string) => ({ notification: { request: { content: { data: { path } } } } }) as never;
  library.useLastNotificationResponse.mockReturnValue(touched("/earthquake/us7000pn9s"));
  await renderRouter("./src/app", { initialUrl: "/" });
  await waitFor(() => expect(screen).toHavePathname("/earthquake/us7000pn9s"));
  expect(library.clearLastNotificationResponse).toHaveBeenCalled();
  await cleanup();
  library.useLastNotificationResponse.mockReturnValue(touched("https://example.com"));
  await renderRouter("./src/app", { initialUrl: "/history" });
  await screen.findByRole("tab", { name: "History" });
  expect(screen).toHavePathname("/history");
  await cleanup();

  // A country that is not open here is opened on the website.
  const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  library.useLastNotificationResponse.mockReturnValue(touched("/jp/earthquake/us1"));
  await renderRouter("./src/app", { initialUrl: "/history" });
  await waitFor(() => expect(openURL).toHaveBeenCalledWith("https://quakesbycountry.vercel.app/jp/earthquake/us1"));
  await cleanup();
  library.useLastNotificationResponse.mockReturnValue(touched("/my/notifications"));
  await renderRouter("./src/app", { initialUrl: "/history" });
  await waitFor(() => expect(screen).toHavePathname("/notifications"));
});

it("shows the choice for another country, and replaces it only when asked", async () => {
  library.getPermissionsAsync.mockResolvedValue(permission(true));
  const saved = { region: "jp", town: "Tokyo", latitude: 35.69, longitude: 139.69, radius: 0, magnitude: 5 };
  const at = Math.floor(Date.now() / 1000);
  await AsyncStorage.setItem("alerts", JSON.stringify({ ...saved, lang: "en", address: "phone:1", at }));
  await renderRouter("./src/app", { initialUrl: "/notifications" });
  expect(await screen.findByText(/^They are for Tokyo\./)).toBeOnTheScreen();
  expect(sent).toEqual([]);
  await press("Town: Choose");
  await fireEvent.press(await screen.findByRole("radio", { name: "Yangon" }));
  await press("Save changes");
  expect(await screen.findByText("Magnitude 4 or more, within 100 km of Yangon.")).toBeOnTheScreen();
  expect(sent).toHaveLength(1);
  expect(sent[0]!.body).toMatchObject({ region: "myanmar", town: "Yangon", radius: 100 });
});
