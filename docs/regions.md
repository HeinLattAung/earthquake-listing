# Plan: every country

**Status: steps 1 to 7 are done and not published.** Written on 2026-12-27. Each step waits for approval, as before.

The idea: the site opens with the country of the visitor, whichever country that is. **Every country has its own page, from USGS,** which covers the whole world. Where a country has an open official service, its page also asks that one. Thailand is the first of those.

## Why official services are worth it

Counted on 2026-12-27, for 2026:

| Listed in 2026  | Thai service (TMD)                  | USGS                       |
| --------------- | ----------------------------------- | -------------------------- |
| Inside Thailand | 198, the strongest 3.9              | 2 in or around the country |
| Myanmar         | 909, of which 336 are 3 or stronger | 84                         |

- 61 Myanmar earthquakes are in both lists. The magnitudes agree on average, but the places are about 34 km apart. So joining the two lists needs care.

- The Thai service (TMD) lists most earthquakes 6 to 15 minutes after they happen, judged by its last ten.
- It also covers **Myanmar**, with many small ones that USGS never lists. So Myanmar gains too.

## How the country is chosen

- Vercel, where the site runs, tells our page the country of the visitor's IP address. No service to pay and nothing to store.
- **The address decides only the start.** A visit to the first page without an earlier choice opens the visitor's country. A switch on every page changes it, and the choice is remembered. An IP address is wrong with a VPN, and many people from Myanmar live in Thailand and look for Myanmar.
- Every country has its own address, such as `/th`. Links that people share always show the same page, whoever opens them, and search engines find each country. Today's addresses stay Myanmar.
- The Android app has no such page, so it asks our server for the country, or uses the choice.

## Services

| Country     | Service | Tried today                                                               | Rules for using it                                                             |
| ----------- | ------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Thailand    | TMD     | Works: every earthquake of this year, and a feed of ten                   | **Not clear.** The site says "all rights reserved", the API has a registration |
| Japan       | JMA     | Works: what people felt in about the last 30 days                         | Allowed when the source is named, and that we edited it                        |
| New Zealand | GeoNet  | Works                                                                     | Allowed when the source is named (Creative Commons)                            |
| Indonesia   | BMKG    | Works: the latest 15 that people felt, and the latest 15 from magnitude 5 | Allowed when BMKG is named. At most 60 requests a minute                       |
| The world   | USGS    | Works, as today                                                           | As today                                                                       |

When the service of a country does not answer, the page shows USGS and says so. The same earthquake in two lists is shown once, and the page names the service it comes from, because two services often give a different magnitude.

## What has to change

Today Myanmar is written into about 25 files: the border, the towns, the map, Myanmar time, the sentences and the name of the site. Colours, lists, search, pictures and notifications can be used again.

## Steps

Changed on 2026-12-27: all countries, not only Thailand. Before, everybody else shared one page for the world.

| Step | What                                                                                                                          | You get                                        |
| ---- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 1    | **Regions in the code.** Myanmar becomes the first region                                                                     | The same site, ready for more countries        |
| 2    | **Thailand,** the first country with two services: TMD and USGS together                                                      | Thailand in English at `/th`                   |
| 3    | **Every country, from USGS.** A script makes border, map, towns and time from public map data, and a page lists all countries | About 240 countries and territories in English |
| 4    | **The country of the visitor,** from the IP address, with a switch on every page that is remembered                           | Everybody starts with their own country        |
| 5    | **More languages,** Thai first                                                                                                | Each needs a native reader                     |
| 6    | **Notifications and the app** for all countries                                                                               | Towns everywhere can be chosen                 |
| 7    | **More official services,** one at a time: Japan, New Zealand, Indonesia                                                      | Weak earthquakes there too                     |

Cost: $0, as before.

## Step 1: what was done

- `src/regions/myanmar/` has everything about the country: border, outline, towns, history since 1900, time zone, and how the pictures are cut. `src/words/regions.ts` has its name and the few sentences that only fit Myanmar. A new country is a new folder and a new entry there.
- Words, pictures, lists and USGS requests are told which region they are for. Leaving it out is a type error, so nothing shows Myanmar by accident.
- Compared with the site before: about 244,000 sentences, 66 pictures and 23 addresses, each with and without USGS, were the same.

## Step 2: what was done

- **`/th`**, with Now, Near me, History and a page for each earthquake, in English and Thai time. It has 953 towns, so nearly every district.
- **Two services in one list.** The newest come from the feed of TMD, those before from its list of the year, and everything since 1900 from USGS. When both list an earthquake (within 30 seconds and 200 km), it appears once, with the numbers of USGS. An old link still finds it.
- **When TMD does not answer,** the page keeps USGS and says since when weak ones are missing. When USGS does not answer, it shows the saved list, as before.
- **100 km behind the border** belongs to the list too, marked "Across the border". The strongest ones that shook the north were there, like the 6.9 near Tachilek in 2011. The 2025 Mandalay earthquake, which was felt in Bangkok, is farther away and **not** in the list of Thailand.
- **Saved: 876 earthquakes,** 201 from USGS and 675 that only TMD lists, all of those from 2026. The picture under the surface is left out on the main page, because nearly all are shallow.
- **Myanmar is unchanged.** All 23 addresses are the same as before, with and without USGS.

Not in this step: the weak ones that TMD lists in Myanmar (they wait for the permission below), notifications, and the app.

### Keeping it up to date

- `TMD_UID` and `TMD_KEY` go into the settings of the project at Vercel, never into the code. Without them the site only has the feed, which is ten earthquakes, and says that weak ones are missing.
- TMD starts its list again each year. Run `node scripts/update-history.ts thailand` with the key **in the last days of December**, or the weak ones of the year are lost.

## Step 3: what was done

- **243 countries and territories,** each with Now, Near me, History and a page for every earthquake, in English and its own time. The address is the code of the country, like `/jp`. Myanmar keeps the addresses without a country, `/my` stays Burmese, and Malaysia is `/malaysia`.
- **`/countries`** lists them all, with a search that also knows other names ("Burma", "Holland"). Every page links to it at the bottom. The switch at the top comes in step 4.
- **Only USGS.** It lists few weak earthquakes in most countries, and the pages say so.
- **Busy countries begin at a magnitude.** The list since 1900 has at most 3,000 earthquakes, so in Japan or Indonesia it leaves out weaker ones. For the last year there are weaker ones too. Each page says from which magnitude it lists.
- **Quiet countries** begin with everything since 1900, and some have no earthquake in the list at all. The page then says that, and that one can still have felt one.
- **Wide countries** have the timeline below the map. Myanmar and Thailand look the same as before.
- **A visitor loads one country,** and a browser test checks it.
- **Size:** the data adds 37 MB to the project. Building the site takes about as long as before.

### Choices to know about

- **Borders** come from Natural Earth and only decide which earthquakes a page lists. Crimea belongs to Ukraine, as the United Nations see it. Somaliland is part of Somalia and Northern Cyprus part of Cyprus. Overseas parts far away, like Réunion or French Guiana, have their own page.
- **Left out:** Antarctica and islands where nobody lives.
- **Names** are the usual English ones that browsers use, with a few exceptions such as Myanmar.
- **Countries with several time zones** use the time of one city, and the page names it.

### Keeping it up to date

Both need a folder with three files: `countries.json` (Natural Earth, 1:10m), `cities1000.txt` and `admin1CodesASCII.txt` (GeoNames).

- `node scripts/update-world.ts <folder>` writes borders, maps and towns.
- `node scripts/update-world-history.ts <folder>` writes the earthquakes and the list of countries. Run it after the other one, and about once a year. It takes some minutes.

## Step 4: what was done

- **The first page opens the country of the visitor.** Vercel tells us the country of the IP address. The site does not store the address or send it anywhere. Without a country, or for one without a page, it stays Myanmar.
- **"Country" at the top of every page** leads to the list, and the site opens with the country chosen there from then on. The language link of Myanmar is remembered too, so somebody who reads Burmese gets Burmese.
- **How it remembers:** a cookie with only the code, like `jp`, for one year. It is there because the visitor chose it, and it is not used for anything else.
- **Links stay as they are.** Only the address without anything behind it changes. `/history`, `/jp` and a link to one earthquake show everybody the same page. The menu of Myanmar never leaves Myanmar.
- **Search engines and the previews of chat apps** always get Myanmar at the first address.
- **On the home screen** the app of Myanmar opens Myanmar, wherever the phone is.

**Vercel's free plan sends the country.** Seen on 2026-12-27: the preview opened Thailand for a visitor in Thailand. Visitors in Thailand start at `/th`.

## Step 5: what was done

- **Thailand in Thai at `/thai`,** every page of it. `/th` stays English, and a link at the top changes the language. It is remembered like the country.
- **The first page follows the browser's language too,** where the country has it: a visitor in Thailand whose browser prefers Thai starts at `/thai`, others at `/th`. For the same reason a Burmese browser in Myanmar now starts at `/my`.
- **Years are in the Thai calendar:** 2014 is 2557. The addresses keep the usual year, so a link works in both languages, and the timeline has round Thai years.
- **Thai names for all 953 towns,** from GeoNames, and for the towns abroad where most earthquakes near the border are. A few small ones keep Latin letters. The search takes Thai and English names.
- **Lines do not break inside a name** in headlines and lists, and the picture for chat apps has Thai letters.
- **One file for each language.** Before, every page carried Burmese. Now a page only loads the words and letters of its own language, so more languages do not make it slower.
- **Not in Thai:** the list of countries, as in Burmese, and the safety advice, which does not exist for Thailand.

**A native reader has to check it before it goes live.** Everything is in [thai.md](thai.md), with the questions first. Until then it is switched off in the site and the app. `NEXT_PUBLIC_THAI=on` in Vercel's settings and a new build switch it on.

To add a language: a file like `src/words/th.ts` (TypeScript lists what is missing), a line in `src/words/langs.ts` and `src/words/load-words.ts`, and its letters in `layout.tsx`, `globals.css` and `draw-letters.ts`.

## Step 6: what was done

- **Notifications for every country,** at `/jp/notifications` and so on, and in Thai at `/thai/notifications`. One device has one choice. On the page of another country, a notice says which town it is for, and nothing changes until you save.
- **The server asks USGS once a minute for the whole world,** magnitude 4 and above, so more countries do not cost more requests. A notification opens the page of a country that lists the earthquake.
- **Within 50, 100 or 200 km the border does not matter.** Somebody in Mae Sai also hears about an earthquake in Myanmar.
- **The app has all countries.** The first time, it asks our server for the country of the IP address, or else takes the one in the settings of the phone, or lets you choose. After that it stays, also on a journey, until you change it with "Country" at the top. Each country remembers its own town.
- **Myanmar comes with the app.** Any other country is loaded once from the website (`/jp/app.json`, usually about 230 KB, at most 2.9 MB before compression), kept on the phone, and then opens without a connection. It is renewed after 60 days.
- **Thai in the app,** with its own letters.
- **Fixed on the website:** a quick click on the language link, before the page had finished loading, lost the filters.

### Good to know

- **Only USGS sends notifications,** so the weak earthquakes of the Thai service do not. The page says USGS.
- "All of a country" ends 7 to 10 km before the edge of its list, which is about 100 km behind the border. The server uses a simpler outline of each country, because it has 10 milliseconds.
- After a very busy minute the server tells people about the 12 strongest first, and the rest in the next minutes.

### Going live, in this order

0. ~~Add quakesbycountry.vercel.app to the Vercel project.~~ Done on 2026-12-27. The code of the server and the app uses it. Since the same day, myanmarquakes.vercel.app and the oldest address lead there, and every page names it as the main address.
1. ~~Make the table of the online server again, with the country, and deploy the server.~~ Done on 2026-12-27.
2. ~~Then the website.~~ Live since 2026-12-27.
3. The app comes last, because it loads its countries from the website.

After `node scripts/update-world.ts`, also run `node scripts/update-areas.ts`. It writes the outlines for the server.

## Step 7: what was done

Each of the three countries now asks its own service next to USGS, once a minute, without a key.

| Country             | Adds                                                               | Matched with USGS in December 2026                 |
| ------------------- | ------------------------------------------------------------------ | -------------------------------------------------- |
| Japan, JMA          | What people felt in about the last 30 days, from magnitude 1.6     | 27 earthquakes, at most 71 seconds and 50 km apart |
| New Zealand, GeoNet | Magnitude 3 and above since December 2025, 957 of them saved       | 451 in 2026, at most 59 seconds and 237 km apart   |
| Indonesia, BMKG     | The latest 15 that people felt, and the latest 15 from magnitude 5 | 15 earthquakes, at most 5 seconds and 34 km apart  |

- **An earthquake in both lists appears once,** with the numbers of USGS, as in Thailand. An old link leads to it.
- **Japan and Indonesia are not saved.** Their services only give the latest ones. A saved part would leave a hole of weak ones that nobody could explain.
- **JMA gives the time only to the minute,** and a position to about 10 km. Its corrections write the position in another way, and the newest report counts. What JMA takes back disappears.
- **GeoNet's blasts and wrong detections are left out.** What only a computer has seen counts for one day.
- **When a service does not answer,** the page shows USGS and says so.
- Each footer names the service as its rules ask. The app has all of this too, because it uses the same code.

### Good to know

- **A link to an earthquake that only JMA or BMKG lists stops working** when they drop it: after about 30 days in Japan, and after some days in Indonesia. The page then says so. Keeping them would need a place to store them.
- Notifications still come only from USGS.
- BMKG moved its files in 2026. The old addresses in its examples lead to the new ones, and we ask the new ones.
- After `node scripts/update-world-history.ts`, also run `node scripts/update-geonet.ts`.
- A new service is a file like `src/data/jma.ts`, a line in `src/data/services.ts` and in `scripts/update-world.ts`, how far apart it may be from USGS in `src/core/join.ts`, and its sentences in `src/words/regions.ts`.

## The name

**Quakes by Country,** for the whole site and the app. It stands in the footer of every page, in the list of countries and in shared links (`src/words/brand.ts`). Each country keeps its own title, such as "Japan earthquakes", because that is what people look for. The app is `app.vercel.quakesbycountry`, which cannot change any more after its first release. The repository, the folder and the server still have the old name, which no visitor needs to see.

## Open

- **Permission from TMD.** On 2026-12-27 the site goes live with both services for Thailand, without a permission from TMD. Still to do: register for a key of our own (`TMD_UID` and `TMD_KEY` in Vercel's settings), and ask what is allowed. Without the key only its ten newest arrive, so after some days the page says that some weak ones are missing. To stop using TMD, take `"tmd"` out of `src/regions/thailand/region.ts` and its rows out of `history.json`.
- **Thai needs a native reader,** like Burmese. The list is [thai.md](thai.md).
- The free limits of the notification server allow about 26,000 messages a day for **all** countries together.

## Sources

Read or tried on 2026-12-27: [TMD earthquakes](https://earthquake.tmd.go.th/), [TMD data](https://data.tmd.go.th/api/index1.php), [JMA terms](https://www.jma.go.jp/jma/en/copyright.html), [GeoNet policy](https://www.geonet.org.nz/policy), [GeoNet search](https://quakesearch.geonet.org.nz/), [BMKG](https://www.bmkg.go.id/data/gempabumi), [Vercel request headers](https://vercel.com/docs/headers/request-headers)

## Known faults

- **Going back at once, on a slow connection, can fail.** The address changes, but the page of the earthquake stays until the next click or a reload. With answers 1.2 seconds late and a browser 4 times slower, this happened in 2 of 36 tries, and with faster answers in none of 72. It looks like a fault of Next.js 16.5.3 when "back" comes while a page still loads. Look again after an update of Next.js.
- **Fixed on 2026-12-28: a touch in the first moment was lost.** Before the scripts of a page have loaded, a field, a choice or a button already takes the touch, but the page did not follow. Now a small script in the page keeps these touches, and they are done as soon as the page can (`src/features/early-touches`). Tried with Chrome only, not with Safari. Share and "Turn on" of the notifications need a recent touch, so after a wait of several seconds the browser may refuse, and the reader has to touch again.
