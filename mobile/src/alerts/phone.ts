import { isRunningInExpoGo } from "expo";
import { Platform } from "react-native";
import type { Address } from "../../../src/data/alerts.ts";
import type { Words } from "../../../src/words/en.ts";

/** The server sends to this name. Android lists it in the settings of the app. */
export const CHANNEL = "earthquakes";

/** Expo Go stops with an error as soon as this library is loaded, and an iPhone uses the website. */
export const hasMessages = () => Platform.OS === "android" && !isRunningInExpoGo();
export const library = () => require("expo-notifications") as typeof import("expo-notifications");

export type Permission = "granted" | "open" | "refused";
type Answer = { granted: boolean; canAskAgain: boolean };
const read = ({ granted, canAskAgain }: Answer): Permission => (granted ? "granted" : canAskAgain ? "open" : "refused");

export const readPermission = async () => read(await library().getPermissionsAsync());

/** Android 13 only asks after the app has a channel. */
export async function askPermission({ alerts }: Words): Promise<Permission> {
  const { AndroidImportance, requestPermissionsAsync, setNotificationChannelAsync } = library();
  await setNotificationChannelAsync(CHANNEL, { name: alerts.page, importance: AndroidImportance.HIGH });
  return read(await requestPermissionsAsync());
}

/** Google makes this address for the app on this phone. */
export async function findAddress(): Promise<Address> {
  const { data } = await library().getDevicePushTokenAsync();
  return { kind: "android", address: data as string };
}

/** Google stops this address at once, also when our server cannot be reached. */
export const dropAddress = () => library().unregisterForNotificationsAsync();
