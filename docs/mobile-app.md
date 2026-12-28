# Plan: the Android app

**Status: version 1.1.0 is published** on [GitHub](https://github.com/HeinLattAung/myanmarquakes/releases) since 2026-12-28: the map first, in cobalt, with an intro ([drafts](design/app2/README.md)). Version 1.0.0 came on the same day. Written and started on 2026-12-27. One step at a time, as with the [website](new-features.md): check it, show the result, get approval, continue.

**Decided on 2026-12-27: the app is for Android, and iPhones use the website.** Everything stays at $0. On iPhone, notifications come from the website after it is added to the home screen.

The app is written in **React Native with Expo**, the website in React. Both live in this repository and share their code, so an earthquake reads the same everywhere. The code also runs in the iPhone simulator, but we do not release or test it there.

## What it has that the website cannot do as well

- **Notifications on the lock screen** for earthquakes near a town you choose.
- **Opens without a connection:** the safety advice, and the last list with a clear "saved on" date.
- An icon on the phone, without opening a browser.

The screens are the same: Now, Near me, What to do, History, and one for each earthquake. English, Burmese and Thai, and [every country](regions.md#step-6-what-was-done). The bottom bar you chose is also what phone apps use.

## What is shared

| Part                                                      | In the app                                                                   |
| --------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Distances, search, filters, grouping (`src/core`)         | The same files. They use nothing from the browser                            |
| Every sentence in both languages (`src/words`)            | The same files                                                               |
| Where dots and lines go in the plots                      | The same files                                                               |
| Towns, land outline, earthquakes since 1900               | The same files for Myanmar. Other countries are loaded from the website once |
| Buttons, lists, drawing the plots, moving between screens | **Written again.** React Native has no HTML or CSS                           |

The app goes in a folder of its own, `mobile/`. The website keeps its place, so its address and its automatic updates do not change.

Checked in step 1: Burmese letters, and the date and number functions of the phone. For all 3,179 saved earthquakes, both phones write the same dates, numbers and descriptions as the website, in both languages.

## What it costs

Nothing, in this form.

| Way to reach people            | Cost       | What to know                                                                                                                |
| ------------------------------ | ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| Android file (APK) from GitHub | $0         | Google is starting to require verified developers. It says worldwide in 2027. Its free account then covers up to 50 devices |
| iPhone, through the website    | $0         | Notifications need iOS 16.4 or newer and the site on the home screen                                                        |
| Google Play (not planned)      | $25 once   | A new personal account must first test with 12 people for 14 days in a row                                                  |
| App Store (not planned)        | $99 a year | The only way to have notifications in an iPhone app                                                                         |

## Notifications

"Magnitude 5.1, 20 km from Mandalay, 12 minutes ago." It says that an earthquake **has happened**. It is not a warning before the shaking, because USGS lists an earthquake minutes later.

- You choose a town, a distance and the smallest magnitude.
- The phone cannot do this alone. A task in the background runs every 15 minutes at best on Android, and whenever the system likes on iPhone. So a small server must look at USGS about once a minute and send the messages.
- **One server for both:** the Android app and the website. It stores a random address for the phone, the town and the choices. No name and no exact location.
- **Android:** through Google's Firebase Cloud Messaging, straight from our server. It is free and needs no card, but it needs a free Firebase project, which you create. Expo's own sending service is not needed, so there is no Expo account.
- **iPhone and other browsers:** through web push, which needs no account at Apple.
- Nobody has to install Expo. It is a tool for building; the finished file is an ordinary Android app. Only Expo Go, our test app, cannot receive these messages, so this step needs a build of our own, made on this Mac.
- The free limits and what is not checked are under [step 5](#5-notifications).

## Steps

| Step | What                                                                                                     | You get                                                               |
| ---- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 1    | **Start.** The empty app with shared code, letters, colours, bottom bar, and the "Now" headline and list | It runs in the Android emulator and the iPhone simulator              |
| 2    | **Pictures.** Map and timeline, and the page of one earthquake                                           | The main screen is complete                                           |
| 3    | **Near me and History**                                                                                  | All screens the website has today                                     |
| 4    | **What to do,** and opening without a connection                                                         | Burmese only after the native reader, as on the website               |
| 5    | **Notifications** for the Android app and the website, with one server                                   | Working on Android, and on an iPhone with the site on the home screen |
| 6    | **Review and release.** Screen reader, large letters, old phones, app icon, Android file                 | A file people can install                                             |

### 1. Start

Ready to look at. [How to run it](../mobile/README.md). It runs in the Android emulator and the iPhone simulator, inside Expo Go.

- **Now:** the headline, "Your city", the latest and the strongest earthquakes, and the red top after a strong one. It asks USGS directly, once a minute and only while it is open. One answer is about 17 KB.
- **Near me and History** are in the bar. They came in step 3.
- It starts in Burmese on a Burmese phone, and remembers the language and the city.
- Without USGS it shows the list that came with the app, with its date.
- Found on the phones and fixed: headings that were not bold on iPhone, tops of Burmese letters cut off on iPhone and with large letters on Android, and Burmese lines that broke inside a word on Android.
- **Not checked:** a real phone, a screen reader, old Android versions, landscape and tablets. The new Burmese phrases (close, no city) are in `mobile/src/words.ts` for the native reader.

### 2. Pictures

Ready to look at, in the Android emulator.

- **Now** has the map with the timeline, the view under the surface, and the choice of 1 year, 10 years or since 1900. Touch a dot, or use Earlier and Later.
- **The page of one earthquake:** the facts, what followed, the surroundings, the cut through the ground, distances from cities, Share, and the links to USGS. It turns red after a strong earthquake, like the first screen.
- A shared link has the address of the website, so it also works for people without the app.
- The calculations of the pictures are those of the website. Only the drawing is new.
- Tried: both languages, all 3,179 earthquakes at once, large letters, landscape, a strong earthquake, and scrolling that begins on a picture.
- **Not checked:** a real phone, how smooth it is on a cheap one, a screen reader, tablets, the iPhone simulator. "Back" (နောက်သို့) is a new Burmese word for the native reader.

### 3. Near me and History

Ready to look at, in the Android emulator.

- **Near me:** choose any town or use your location. It says how far away the latest and the nearest earthquakes were, with a map, a circle of 50, 100 or 200 km, and a list by date, distance or magnitude. The town you choose is also "Your city" on the other screens.
- **Your location** is asked for only when you press the button. It stays in the memory of the app and is never saved or sent by it. The app only asks for the approximate location. Android never uses satellites for that, so the phone's Location Accuracy must be on; if it is off, a button opens Android's own question to switch it on. Found on a real phone on 2026-12-28, where the app only said that the location is not available.
- **History:** all earthquakes since 1900, by town, years, magnitude and depth, with the picture, the list and the table of decades. Now and the page of an earthquake have links to it, and "back" returns to where you were.
- Everything works from the list inside the app. Nothing more is downloaded.
- Found in the emulator and fixed: the first touch on a town only closed the keyboard; the location was not found on a phone without Google's location help; and years broke in the middle in the Burmese table.
- Tried: both languages, giving and refusing the location, a small town, large letters, landscape, and going back.
- **To check in step 5, with a build of our own:** that Android only offers the approximate location. The app is set to ask for no more, but inside Expo Go the question is the one of Expo Go, which also offers the exact one.
- **Not checked:** a real phone and how long it takes to find itself, a screen reader, tablets, typing a town with a Burmese keyboard. Two new Burmese sentences are in `docs/burmese.md` for the native reader.

### 4. What to do, and opening without a connection

Ready to look at, in the Android emulator.

- **What to do** is the fourth entry in the bar: what to do while it shakes, with pictures, then when it stops, and before the next one. After a strong earthquake, the red top links to it.
- The advice and its sources are those approved in the plan of the [website](new-features.md). It is in `src/words/safety.ts`, ready for the website too. A test compares it with the list for the native reader.
- **The Burmese advice is not in the app,** because no native reader has approved it. A reader of Burmese sees the pictures, the English advice, a sentence that says why, and a link to UNICEF's advice in Burmese. After the approval, only the Burmese lines are added.
- **Without a connection** every screen opens. The app keeps the last list it got from USGS on the phone, and says when it was saved. It keeps trying, and catches up by itself when the connection is back.
- Tried: starting in airplane mode, coming back online, both languages, large letters, a small phone, landscape, and a made-up strong earthquake.
- **Not checked:** a real phone and a screen reader. Expo Go still loads the app from this Mac, so opening the installed file without a connection is checked in step 5.
- **Still open for the native reader:** what to do on a motorbike, and which emergency numbers work. No source we have answers that.

### 5. Notifications

The server is **online since 2026-12-27.** The page on the website is live since the same day, and the Android app is connected since 2026-12-28.

- **A new page, "Notifications",** on the website and in the app, with a bell button on Now and Near me. You choose a town, 50, 100 or 200 km or the whole country, and magnitude 4, 5 or 6 or more. The first notification comes at once, so you see that it works.
- The page says in bold that notifications come after the shaking, not before.
- **The server** is in [`server/`](../server/README.md), on Cloudflare. It asks USGS every minute. A touch on a notification opens the page of the earthquake. When USGS corrects an earthquake, only people whose magnitude is newly reached hear about it.
- Nothing older than 3 hours is sent. If USGS lists an earthquake later than that, nobody gets a message.
- If the server has not reached USGS for 15 minutes, the page says that the notifications are late.
- **On an iPhone,** the page explains how to add the site to the home screen first.
- Tried: a made-up magnitude 7.7 went from the server on this Mac through Google's push service to a real Chrome, once and not twice, and turning off worked.
- **Tried online:** the check of USGS runs every minute. A made-up earthquake reached a real Chrome in 2 seconds, and only our own pages may subscribe.
- **Computing time online:** Cloudflare allows 10 milliseconds. The check took 2 to 4, a group of 8 people 4 to 8. Turning notifications on took 2 to 13, and nothing was refused.
- **The first app of our own** (33 MB) was built on this Mac and runs in the emulator. Android only offers the approximate location, and the app opens in airplane mode with its last list.
- **Not checked:** an iPhone; a real phone; phones without Google Play services, where the app cannot get messages; many people at once on the online server; a screen reader. The new Burmese sentences are in `docs/burmese.md` for the native reader.

**Free limits** (read on 2026-12-27; none of these pages asks for a card):

| Service           | Free each day         | What we use                                                 |
| ----------------- | --------------------- | ----------------------------------------------------------- |
| Cloudflare server | 100,000 requests      | About 1,440, and a few for each person who changes a choice |
| Cloudflare queue  | 10,000 operations     | 3 for every 8 people who get a message                      |
| Cloudflare list   | 100,000 written rows  | A few thousand                                              |
| Google Firebase   | No price for messages | Android only                                                |

So 500 people can each get about 50 messages a day, and 5,000 people about 5. The server accepts at most 5,000. After a very strong earthquake there can be more than that, and then messages stop until the next day (UTC).

**What only you can do:**

1. ~~Say yes to putting the server online in your Cloudflare account.~~ Done.
2. ~~Create a free Firebase project and give its key to the server.~~ Done on 2026-12-28: project `quakesbycountry`, Android app `app.vercel.quakesbycountry`. The key is at Cloudflare as a secret, never in the repository or a chat.

"Did you feel it?" joins the app after it works on the website.

**Checked on this Mac:** Xcode 27.3 with iPhone simulators, and Android Studio with one emulator, are installed. Expo 58 needs Xcode 26.4 or newer, and runs on iOS 16.4 and Android 7 or newer.

### 6. Review and release

**Published on 2026-12-28,** after a test on a real phone.

- **Version 1.0.0** is built and signed with a key of our own. The file has 50 MB and runs on phones with 32 and 64 bits. How to build it is in [`mobile/README.md`](../mobile/README.md).
- Tried in the emulator with the live website and server: the first start opened the country of the visitor, changing to Japan, all four entries of the bar, and starting in airplane mode.
- **Notifications work,** with the Firebase project `quakesbycountry`. The first message came about a second later, on the lock screen while the app was closed, and also while it was open. A touch on it opened the right page, and turning them off deleted the entry on the server.
- Found and fixed: while the app is open, `expo-notifications` 58.1 drops messages like ours, so the app shows them itself (`mobile/src/alerts/message-taps.tsx`).
- **Not checked:** a message about an earthquake on Android (it takes the way of the first message, and the queue before it was tried with Chrome), an old phone, a screen reader.
- **On a real phone:** the first message arrived, and the app found the location.
- To put a made-up message into the online queue, a small helper has to run at Cloudflare. A producer in `wrangler dev` with `"remote": true` answers "queued", but nothing arrives.

### 7. The new look: version 1.1.0

**Published on 2026-12-28.** Every screen is new: the intro, the map behind the sheet, the sortable table, the drawn steps of "What to do", the page of an earthquake and the notifications. The data, the server and the website stay the same.

- Looked at in the emulator: Myanmar and Japan, English and Burmese, large letters, a small phone, and the red state.
- **Not checked:** the last two pages on a real phone, a screen reader, an iPhone.

## Decisions

- **$0, Android app, website for iPhone.** Decided on 2026-12-27.

## Sources

Read on 2026-12-27.

- Expo: [versions](https://docs.expo.dev/versions/latest/), [shared repositories](https://docs.expo.dev/guides/monorepos/), [notifications](https://docs.expo.dev/versions/latest/sdk/notifications/), [setup](https://docs.expo.dev/push-notifications/push-notifications-setup/), [cost](https://docs.expo.dev/push-notifications/faq/), [background tasks](https://docs.expo.dev/versions/latest/sdk/background-task/)
- Google: [Firebase pricing](https://firebase.google.com/pricing), [tests before release](https://support.google.com/googleplay/android-developer/answer/14151465), [developer verification](https://developer.android.com/developer-verification), [free account for 50 devices](https://developer.android.com/developer-verification/guides/limited-distribution)
- Cloudflare: [server limits](https://developers.cloudflare.com/workers/platform/limits/), [queue prices](https://developers.cloudflare.com/queues/platform/pricing/), [list prices](https://developers.cloudflare.com/d1/platform/pricing/)
- Web push: [on iPhone](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), standards [RFC 8291](https://www.rfc-editor.org/rfc/rfc8291) and [RFC 8292](https://www.rfc-editor.org/rfc/rfc8292)
- Apple: [free and paid accounts](https://developer.apple.com/support/compare-memberships/)
- Not checked again today: the store prices of $25 and $99
