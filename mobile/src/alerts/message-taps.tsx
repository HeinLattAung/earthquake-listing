import { type Href, useRouter } from "expo-router";
import { useEffect } from "react";
import { Linking } from "react-native";
import { langsOf, siteName } from "../../../src/words/langs.ts";
import { useRegion } from "../settings.tsx";
import { SITE } from "../site.ts";
import { CHANNEL, hasMessages, library } from "./phone.ts";

if (hasMessages()) {
  library().setNotificationHandler({
    // Also while the app is open.
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  // While the app is open, the library drops what comes from our server, so the app shows it itself. The same name
  // lets a correction replace the first message.
  library().addNotificationReceivedListener(({ request: { identifier, content, trigger } }) => {
    if (!trigger || !("type" in trigger) || trigger.type !== "push") return;
    const { title, body, data } = content;
    void library()
      .scheduleNotificationAsync({ identifier, content: { title, body, data }, trigger: { channelId: CHANNEL } })
      .catch((error: unknown) => console.error("A message could not be shown:", error));
  });
}

/** A touch on a notification opens the page of its earthquake, also when the app was closed. */
export const MessageTaps = () => (hasMessages() ? <Taps /> : null);

function Taps() {
  const response = library().useLastNotificationResponse();
  const router = useRouter();
  const { id } = useRegion();
  useEffect(() => {
    if (!response) return;
    const path = response.notification.request.content.data?.path;
    // Otherwise the next start would open it again.
    library().clearLastNotificationResponse();
    // "/jp/earthquake/us7000abcd", and without the country for Myanmar in English.
    const parts = /^(?:\/([a-z-]+))??(\/(?:earthquake\/[\w-]+|notifications)?)?$/.exec(
      typeof path === "string" ? path : "",
    );
    if (!parts) return;
    const [, site = "en", page] = parts;
    const isHere = langsOf(id).some((lang) => siteName({ lang, region: id }) === site);
    if (isHere) router.push((page ?? "/") as Href);
    // Of a country that is not open here.
    else void Linking.openURL(SITE + path).catch(() => {});
  }, [response, router, id]);
  return null;
}
