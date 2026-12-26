# Redesign roadmap

**Status: all nine steps are done. The site went live on 2026-12-27.** The rules are in [DESIGN.md](../DESIGN.md) and the chosen main screen is in [design/step1](design/step1/README.md). One step at a time: build, check in a browser, show the result, get approval, continue. Everything stays free to run.

## Who it is for

Someone in Myanmar who just felt shaking, or heard about it, and opens the page on a phone. They ask: **was that an earthquake, where, and how strong?** On a calm day they ask a slower question: **is this normal here?**

Employers are the second audience. They should see within a minute that the product is thought through and the code is sound.

## What is wrong today

Checked on 2026-12-26, in the live app and against the USGS data.

| Problem                                                                                                                                                                                                                                                                | Fixed in |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| **Today's earthquakes are missing.** The request ends at midnight UTC at the start of today, so a new earthquake can take up to a day to appear                                                                                                                        | 2        |
| **About 3 in 10 earthquakes are missing.** The app looks for "Myanmar" in the place name, but USGS names the nearest town, which may be across the border. In the last year 78 were inside the border. The app's rule finds 54 of them, and also counts 3 from outside | 2        |
| **The page is almost empty.** Today it shows one row. Total 1, maximum 4.6 and average 4.6 all describe the same earthquake                                                                                                                                            | 4        |
| No map, no depth, no history and no link to an earthquake                                                                                                                                                                                                              | 4, 5, 6  |
| It does not say that USGS lists few earthquakes below magnitude 4 here, so an empty list looks like "nothing happened"                                                                                                                                                 | 4        |
| Blurred glass card, gradient icon, three number boxes, Inter: the look of a template                                                                                                                                                                                   | 1, 3     |
| Low contrast in the small text. English only                                                                                                                                                                                                                           | 3, 7     |

Worth keeping: it is free, needs no key, and answers without a sign-in.

## The idea: one country, one axis

Myanmar is tall and narrow, and its main fault, the Sagaing, runs north to south. So the map and the timeline **share the same vertical axis**. Each earthquake appears twice at the same height: where it was, and when it was.

![Sketch with real data, 2016 to 2026](design/concept-sketch.png)

This is a rough sketch, but the data is real: 828 earthquakes. Three things show without explanation:

- the red line down the middle is the Sagaing fault
- the 2025 Mandalay earthquake is a vertical stroke, because its aftershocks followed the fault for hundreds of kilometres
- the deep earthquakes, in teal, stay in the west

This is the one bold element. Everything around it stays quiet.

## Identity

Settled in step 1. [DESIGN.md](../DESIGN.md) has the exact rules.

- **Colour:** white page, pale jade land, dark blue-green ink. Colour means depth only: ruby is shallow, amber is middle, teal is deep. Size means magnitude. Nothing depends on colour alone.
- **Type:** Archivo. Its adjustable width gives narrow map labels and wide headings from one family. Noto Sans Myanmar for Burmese.
- **Underground view:** the same earthquakes by depth, in a dark section below the map.
- **Shape:** no cards. Position, space and thin lines organise the page.
- **Motion:** only when something changes, such as a new earthquake arriving or a period being selected. Off when the visitor asks for reduced motion.
- **Words:** plain. "Magnitude 4.6, 16 km south of Nyaungdon, 7 days ago."
- **Honest:** it is not a warning system, and it says so.

## Language and architecture

I read "change language" as the programming language: **JavaScript becomes TypeScript**. Burmese for the interface is step 7.

| Part             | Choice                          | Why                                                                             |
| ---------------- | ------------------------------- | ------------------------------------------------------------------------------- |
| Framework        | Next.js, React                  | A page for each earthquake that can be shared; stays on free Vercel hosting     |
| Components       | shadcn/ui, Tailwind             | Accessible parts whose code we own and restyle completely                       |
| Map and timeline | Our own SVG and canvas          | No map service, no key, and the shared axis needs it                            |
| Data             | USGS, plus a saved history file | Live events stay fresh; history since 1900 loads fast and works if USGS is down |
| Tests            | Vitest and Playwright           | Logic, then real browser use                                                    |

```text
src/
  core/        Plain TypeScript, no React: earthquakes, border, algorithms. Fully tested
  data/        USGS client, validation, history file
  features/    main-screen, plots, earthquake, later history
  components/  Shared interface parts
  app/         Pages only
```

`core` imports nothing from the other folders.

### Algorithms

From your list, the ones that do a real job here:

| Algorithm                | Job                                                 |
| ------------------------ | --------------------------------------------------- |
| Hash table               | Merge live and saved data without duplicates        |
| Merge step of merge sort | Join the two time-ordered lists                     |
| Binary search            | Find a period quickly while the timeline is dragged |
| Heap and priority queue  | The strongest earthquakes in any period             |
| Quick select             | The typical (median) depth and magnitude            |
| Kruskal with union-find  | Group a main earthquake with its aftershocks        |
| Breadth-first search     | Walk through such a group in order                  |

Left out: Dijkstra, Bellman-Ford, Huffman, topological sort, red-black tree and the text-search algorithms. With about 3,200 earthquakes and no routes, they would only be decoration.

## Steps

### 1. Design direction

Study real products (USGS, GeoNet, EMSC, the Japan Meteorological Agency) and note what works. Then the main screen as three HTML designs with real data, on desktop and phone: the idea above and two alternatives.

**You get:** three screens to choose from, then `DESIGN.md` with the rules.

### 2. Data and architecture

The TypeScript project, the USGS client, the border check, the history file and the algorithms. Fixes both data bugs.

**You get:** correct data, with tests that prove it. The page is still plain.

**Done on 2026-12-26.** What changed from the plan, and what to know:

- **The sea counts too.** A magnitude 5.2 on 18 May 2026 was 5 km off the coast near Yangon, and 62 people reported it. A check of the land border alone would hide it. The catalogue now holds earthquakes inside the border and up to 100 km offshore, and never ones inside a neighbour. That is 85 in the last year.
- **All magnitudes are kept,** because a small earthquake can still be felt. 3,300 since 1900 (3,179 after step 6). Old records without a magnitude, about 200, are left out.
- **No old pages.** The usual Next.js cache shows the old page first and refreshes afterwards. After a quiet night that would hide a new earthquake, so visitors share a fresh answer for at most 60 seconds instead.
- **If USGS fails,** the page shows the saved list and its date, and tries again after 10 seconds.
- **Aftershock groups are an estimate.** They use a standard rule (Gardner and Knopoff, 1974). For Mandalay 2025 it finds 42 of the 57 earthquakes along the fault in the first 30 days, because that break was unusually long. The interface should say "at least".
- `npm run update-history` refreshes the saved file. It is not urgent: live data covers everything since the file was saved.

### 3. Foundation

Colour, type, spacing and motion tokens. Buttons, period picker, list rows, messages, loading, empty and error states.

**You get:** one internal page showing every part in every state.

**Done on 2026-12-26.** What to know:

- Run `npm run dev` and open `/design`. Search engines are told to ignore that page.
- shadcn/ui gave the starting code for the button. The period choice, city picker and fields use the browser's own controls instead, because phones show their own picker and arrow keys work without extra code.
- The home page already uses the new headline, lists, header and footer with live data.
- Tested in Chrome only. Safari followed in step 8.

### 4. Main screen

The latest earthquake in one sentence with the distance from your city, then the map and timeline, the underground view and the lists. Select an earthquake anywhere and it is marked everywhere. A red headline for a week after a strong earthquake. Phone layout designed separately, not shrunk.

**You get:** the new product, usable from start to finish.

**Done on 2026-12-26.** What changed from the plan, and what to know:

- **The timeline reaches further south.** Since step 2 the catalogue includes the sea, and 449 earthquakes since 1900 lie south of where the prototype's timeline ended. The description moved from beside the coast to just below the timeline.
- **No city is chosen at first,** as DESIGN.md says. The prototype showed Yangon. The choice stays on the device.
- **An open page stays current.** It asks our own server every minute, and at once when someone returns to it. Only when something changed does it load the list again.
- **Older earthquakes load on demand.** The page brings 10 years, about 30 KB. "Since 1900" fetches the rest once.
- The outline of the country is simplified with Douglas-Peucker, from 270 KB to 10 KB. That is one more algorithm in real use.
- "Open this earthquake" comes with step 5. A link that leads nowhere would be worse than none.
- `npm run test:browser` builds the site and uses it in Chrome, on a desktop and a phone size. A small stand-in for USGS gives the same earthquakes every time.

### 5. Earthquake page

A page with its own link for each earthquake: place, local time, depth, nearby cities, reports from people who felt it, and its aftershocks. A preview image for Facebook and chat apps.

**Done on 2026-12-26.** What changed from the plan, and what to know:

- **"What followed", not "aftershocks".** The groups come from a rule of thumb (Gardner and Knopoff, 1974), not proof. The page says "at least" and that the rule can be wrong. Weaker earthquakes that came before are counted apart.
- **How usual it is.** The page counts what is listed within 150 km since 1900 and how many were at least as strong.
- **The cut through the ground is new.** It uses the same scale for depth and distance, and is only as deep as the earthquakes it shows.
- **Links keep working.** USGS sometimes replaces an id. An old link is then sent to the new page.
- **Going back finds the same view.** The main screen keeps the period and the selection in its address.
- When USGS is down, a missing page says to try again, because a new earthquake is not in the saved list.
- The preview image needs the address of the live site, which Vercel provides. Check it on Facebook after the release in step 9.

### 6. History

All earthquakes since 1900, with filters for period, magnitude and depth, and place search. Filters stay in the link. It explains that older records are incomplete, so more dots does not mean more earthquakes.

**Done on 2026-12-26.** What changed from the plan, and what to know:

- **Place search uses real distance.** "Near Mandalay" finds everything within 100 km, not only what USGS describes with that name. The positions of 70 small towns are worked out from the descriptions themselves ("16 km south of Nyaungdon"); `npm run update-towns` does it again. Two towns were left out because their distances do not meet: Pyin Oo Lwin and Mae Hong Son.
- **Old names work:** Rangoon finds Yangon.
- **121 earthquakes were removed from the list.** USGS gives them magnitude 0, which means nobody measured it. The site showed them as "Magnitude 0.0". The saved list now has 3,179.
- **A table explains the incomplete lists.** It sets all listed earthquakes beside those of magnitude 6 or more, for each decade. The first grows a lot, the second does not.
- The headline is the result in words and comes after the filters, so the filters stay where they are.
- The server answers with the first 50 rows. The rest loads once and is shared with "Since 1900" on the main screen.

### 7. Burmese

The whole interface in Burmese and English, including numbers, dates and line breaks. The wording still needs a native reader.

**Done on 2026-12-26, except for the check by a native reader.** The list for it is [burmese.md](burmese.md). What to know:

- **Burmese has its own addresses:** `/my`, `/my/history`, `/my/earthquake/…`. A shared link opens in the language it was sent in. The English addresses did not change.
- **The switch in the header keeps the page and the filters.** The site does not guess the language of a visitor.
- **All words are in `src/words`,** one file for each language with the same shape. TypeScript finds a missing sentence, and a test finds English left in the Burmese.
- **Town search takes Burmese and English names.** Small towns abroad and Kanbe stay in Latin letters.
- **Lines in headlines break between phrases.** Browsers break Burmese inside words such as ပြင်းအား. A number stays with its unit.
- **Dates in Burmese lists are numbers** (၂၄-၁၂-၂၀၂၆), because the names of the months did not fit on a phone.
- **The preview image draws Burmese with sharp,** which Next.js already installs. The usual way does not stack the letters. Check it on Vercel in step 9.
- Without JavaScript, the page for a wrong address stays empty. It still answers 404.

### 8. Review and polish

Done. Checked at phone, tablet and desktop sizes in Chrome, and in Safari on the iPhone 17e simulator (iOS 27.3).

| Found                                                                                                                          | Fixed                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| The page jumped when the letters arrived, because the header wrapped and headline widths were in `ch`. Layout shift up to 0.36 | One-line header from 360 px, headline widths in `em`. Now 0.02 or less                  |
| Letters: 172 KB on English pages, 323 KB on Burmese ones                                                                       | 88 KB and 127 KB. Our own smaller Burmese file, loaded early on Burmese pages only      |
| The map was empty until scripts had run                                                                                        | The country is in the page from the start                                               |
| A slow USGS kept the page empty for up to 8 seconds                                                                            | After 4 seconds the newest list we have is shown, and an open page catches up by itself |
| When USGS failed, the site went back to the saved list                                                                         | It keeps the newest list it has read                                                    |
| Keyboard focus was lost at both ends of Earlier and Later, and after Clear filters                                             | It stays, or moves to the result                                                        |
| Screen readers did not hear when older earthquakes had loaded                                                                  | The new count is announced                                                              |
| Underground dots were weak on top of the country                                                                               | At least 3:1, measured from a picture                                                   |
| Phones may recolour a light site in dark mode, and here colour means depth                                                     | The site states that it is light only                                                   |

- Speed was measured in Chrome with a slow phone processor and 700 kbps. Text shows after about 1.7 seconds.
- **Not tested:** a person using VoiceOver or TalkBack, a real iPhone or Android phone, and iPhones older than iOS 27. The accessibility tree was read in Chrome and Safari instead.

### 9. Release

Done. README, checks on GitHub for every pull request, `vercel.json`, and the live site.

- The Vercel project was set to "Other", for a site without a build step. `vercel.json` changes it to Next.js. Without it, the live site would have been empty.
- The site runs in Singapore, the Vercel region closest to Myanmar on the free plan.
- GitHub's machine has no Burmese letters. That showed that the language link could cut off the site name on such a device, so the word now has its own 1.5 KB font.
- `/design` stays online. Search engines are told to ignore it.

## How the ten references are used

I read the main guide of the first seven and the relevant guides in 9 and 10. For 8, shadcn/ui, I only checked the project page and version. None are installed: Taste Skill, for example, adds a script that runs after every reply.

| #   | Reference           | Used for                                                         | Steps   |
| --- | ------------------- | ---------------------------------------------------------------- | ------- |
| 1   | frontend-design     | One bold idea, and a list of generic looks to avoid              | 1, 3    |
| 2   | Hallmark            | Rules for app screens: four states, filters in the link          | 3 to 6  |
| 3   | Impeccable          | Critique and polish passes                                       | 4, 8    |
| 4   | Taste Skill         | Study similar products; compare the weakest screen with them     | 1, 8    |
| 5   | UI/UX Pro Max       | Checklist for touch, forms and charts                            | 3, 8    |
| 6   | Vercel agent-skills | React speed rules, interface review                              | 2, 8    |
| 7   | design-md           | The `DESIGN.md` format only. Copying a brand would not be unique | 1       |
| 8   | shadcn/ui           | Base for the components                                          | 3       |
| 9   | motion-ref          | Choosing motion for charts and feedback                          | 3, 4    |
| 10  | ibelick skills      | Interface baseline, accessibility, finding references            | 1, 3, 8 |

They disagree in places. Your ten rules decide first, then `DESIGN.md`.

## Sources

- Earthquakes: USGS Earthquake Hazards Program
- Border: Natural Earth, public domain. An earthquake within 10 km of a land border is marked "near the border", because both its position and the border can be slightly wrong
