# Design

The rules for every screen. When a screen needs something else, change this file first. The [main screen prototype](docs/design/step1/main.html) shows them in use: run `node docs/design/step1/serve.mjs`, then open http://localhost:5201.

Chosen on 2026-12-26: direction A, with "Your city" and the strong headline from B, and the underground view from C. The [comparison](docs/design/step1/README.md) has all three.

## Idea

**One country, one axis.** Myanmar is tall and narrow, so the map and the timeline share north to south. Each earthquake appears twice at the same height, and selecting it draws a line between the two. This is the one bold element. Everything else is quiet.

The reader has often just felt shaking and is on a phone. The first screen answers in this order: what, where, when, how far from me. After that: is this normal?

## Main screen, top to bottom

1. **Headline.** One sentence with magnitude and place, then the time.
2. **Your city.** The distance from the headline earthquake.
3. **Map and timeline.** The timeline reaches as far south as the map, and the selected earthquake is described just below it.
4. **Under the surface.** The same earthquakes and the same selection, by depth.
5. **Lists.** Latest and strongest. They also give access to the plots without a mouse.

A selection is shared: choose an earthquake anywhere and it is marked everywhere.

## Earthquake page, top to bottom

1. **Headline.** The same sentence, colours and city choice as on the main screen.
2. **Share, and links to USGS.** "Tell USGS if you felt it" shows for 30 days.
3. **Four facts.** Depth, reports, how usual it is here, before and after. Lines divide them, not boxes.
4. **Map and timeline** of the surroundings, 150 km each way. "What followed" shows 30 days, "Since 1900" shows all.
5. **Below the ground here.** A cut from west to east at true scale.
6. **Lists.** The strongest that followed, or the strongest nearby, and the distance from cities.

Say "followed", never "aftershock", and always "at least". The grouping is a rule of thumb.

## History page, top to bottom

1. **Filters.** Near, from, to, magnitude, depth. They work at once, together, and stay in the address.
2. **The result as a headline:** "10 earthquakes of magnitude 5 or more within 100 km of Mandalay since 1950".
3. **Map and timeline** of the result, with a circle around the town.
4. **List,** newest or strongest first, 50 at a time. Each row opens the earthquake.
5. **The list grew, not the earthquakes.** A table by decade. Its bars use `control`, never a depth colour.

## The menu

- **On a computer:** links on one line at the top. **On a phone (under 48rem):** a bar at the bottom. The user chose it on 2026-12-27.
- The bar is white on every page, also below a red header. Red belongs to the earthquake, not to the menu.
- Icon and word together, never an icon alone. The current page has a dark line on top and a bold word.
- It covers 60 pixels and the safe area of the phone. The footer leaves that room, and so does the keyboard focus.
- Only pages that exist. Four is the most that fits in Burmese.

## The Android and iPhone app

The same rules, sentences, colours and bar as the website on a phone. What is different:

- The city is chosen in a sheet, because phones have no list field of their own that looks the same on both.
- Letters grow with the setting of the phone. Normal text has no limit. Headlines stop at 1.2 to 1.5 times and the bar at 1.4, or a single word would fill the screen.
- Above 1.3 times, the date in a list moves below the place.
- A row in a list opens the page of that earthquake. On the website it selects the earthquake in the pictures first, but on a phone the pictures are out of sight by then.
- That page has a way back at the top and no bar.
- Names in the pictures have a light background instead of a halo. The selection is drawn above them.
- Every Burmese sentence uses `Phrases`, not only headlines: Android breaks lines inside words.

## Near me, top to bottom

Built at `/near`. Only towns that the list covers can be chosen.

1. **The answer as a headline:** "The latest earthquake near Mandalay was 74 km away". Before a choice, the question. Then what it was and when, and the nearest one.
2. **Town, or "Use my location".** Beside them: the location stays on the device.
3. **Map and timeline** with a circle. The visitor's place has the line and the bold label. The latest earthquake is marked.
4. **List,** newest first. The distance is on the right.

## What to do, top to bottom

Designed, not built yet.

1. **"Drop. Cover. Hold on."** at the size of the strong headline, with three pictures. It must work for someone who cannot read.
2. **Stay inside,** then the one exception between two dark lines. Nothing is hidden behind a click.
3. **Somewhere else, when it stops, before the next one.** What cannot wait comes first: the coast.
4. **Sources.** Every sentence can be traced to one.

The page is white, never red. In Burmese, every sentence uses `Phrases`, so that "not" never stands on another line than its verb.

## Did you feel it?

Designed, not built yet. On the earthquake page, after the links and before the facts, for 30 days.

- **Strength is a height, in `ink`:** five steps beside a word, and a bar on the map. Never a circle or a depth colour, because those mean magnitude and depth.
- Always "visitors reported" and "not checked". Under 3 reports: "Too few to say".
- Someone who reports damage gets a link to "What to do".

## Headline states

| State  | When                                                    | Look                     |
| ------ | ------------------------------------------------------- | ------------------------ |
| Usual  | No earthquake of magnitude 6 or more in the last 7 days | White, 48 px headline    |
| Strong | One of magnitude 6 or more in the last 7 days           | Red band, 80 px headline |

- A strong earthquake keeps the headline for 7 days, even when smaller ones follow. The line below counts them and gives the strongest.
- There is no green "all clear". A quiet list does not mean safe, and the page must never suggest it.
- Before a city is chosen, show the choice and no distance. Remember the choice on the device only.

## Colour

| Token           | Light     | Underground    | Strong band | Used for                                                        |
| --------------- | --------- | -------------- | ----------- | --------------------------------------------------------------- |
| `page`          | `#ffffff` | `#123c46`      | `#b3263a`   | Background                                                      |
| `land`          | `#dde7df` | `#7f9f94`, 25% | not used    | The country                                                     |
| `ink`           | `#17262e` | `#f1f6f3`      | `#ffffff`   | Text, focus ring, main controls                                 |
| `soft`          | `#53636b` | `#b5cbca`      | `#ffffff`   | Secondary text                                                  |
| `line`          | `#c5d0d0` | `#3b626a`      | `#d9808c`   | Dividers, guides, controls that are off                         |
| `control`       | `#7c8b91` | `#7fa0a4`      | `#ffffff`   | Edges of fields and buttons                                     |
| `hover`         | `#f1f5f3` | `#1a4954`      | `#9f2033`   | Under the pointer                                               |
| `press`         | `#e4ebe7` | `#225561`      | `#8c1b2c`   | Pressed                                                         |
| `selected`      | `#dde7df` | `#2a5d69`      | not used    | The selected row                                                |
| `selected-soft` | `#43525a` | `#d3e2e0`      | `#5c0f1c`   | Secondary text on `selected`, text of a main button that is off |
| `shallow`       | `#b3263a` | `#ff9276`      | not used    | Under 30 km                                                     |
| `middle`        | `#a86a00` | `#f3c65a`      | not used    | 30 to 70 km                                                     |
| `deep`          | `#1f6f78` | `#79dcd3`      | not used    | Over 70 km                                                      |

- The values live in [globals.css](src/app/globals.css). Put `surface-underground` or `surface-alarm` on a section and everything inside follows. Tailwind's own colours, text sizes and shadows are switched off.
- In a plot, **colour means depth and size means magnitude.** Never use the depth colours for buttons, links or decoration.
- Depth and magnitude are always also written as text for the selected earthquake.
- Text contrast is at least 4.5:1. Plot marks and control edges are at least 3:1. `npm test` checks every pair in the table.
- The dark teal belongs to the underground view. It is not a dark theme. There is no dark theme yet.
- No gradients, glow or shadows.

## Type

Archivo for Latin, Noto Sans Myanmar for Burmese. Both are served from our own site. Headlines get their width in `em`, never `ch`, so the page does not jump when the letters arrive.

| Use                            | Size         | Weight             | Width |
| ------------------------------ | ------------ | ------------------ | ----- |
| Headline, strong               | 80, phone 52 | 640                | 108%  |
| Headline                       | 48, phone 32 | 640                | 108%  |
| Section title on dark          | 28           | 620                | 104%  |
| Selected earthquake            | 24           | 620                | 104%  |
| List title, magnitude in a row | 20           | 620 to 640         | 100%  |
| Text                           | 16, lead 18  | 400                | 100%  |
| Small text                     | 15           | 400                | 100%  |
| Plot labels                    | 14, phone 12 | 400, your city 700 | 88%   |

- Numbers use equal widths. Check the decimal point at large sizes: in another font, "7.7" looked like "77".
- Sentence case everywhere. No capitals for labels, no small label above a title.
- Burmese text needs more line height, at least 1.7, and headlines 1.5. Burmese headlines are a little smaller, because the words are wider. Test every headline in every language.
- Thai needs less: 1.7 for text, 1.3 to 1.45 for headlines, in the Burmese sizes. Its years are in the Thai calendar.
- Use `Phrases` for Burmese and Thai headlines and place names, so a line never breaks inside a word. Put `\u00a0` between a number and its unit.
- Every sentence is in `src/words`, in every language. Nothing is written in a component.

## Space and shape

- Steps: 4, 8, 12, 16, 24, 40, 64 pixels. Page width is at most 1376 pixels, with 40 at the sides and 16 on a phone.
- No cards. Position, space and thin lines organise the page. The underground view is the only filled section, apart from the strong band.
- Corners: 4 pixels on controls, none elsewhere.
- Touch targets are at least 44 pixels high.

## Plots

- Dots are partly transparent, with larger ones behind smaller ones, so nothing hides.
- Pointing at a dot previews it, a click or tap selects it. "Earlier" and "Later" step through the period.
- Your city always has its line and a bold label. Another city's label gives way when they are too close. On a phone the labels are at the left end of the timeline, away from the newest dots.
- Phones start with 1 year, larger screens with 10 years. The phone layout keeps the shared axis.
- Underground: north is to the right, seen from the east. Depth is stretched, and the page says so. Depth lines fit the deep western band, so state that depths elsewhere are approximate, or read them from the text.
- Earthquakes up to 100 km offshore are included, so plots need room for the sea in the west and south.
- Aftershock counts are estimates: write "at least 42".
- Dots are drawn on a canvas, because "since 1900" has almost 10,000. Lines, labels and marks are SVG above and below it.
- Say which magnitudes are included. Older records are incomplete, so never present more dots as more earthquakes.

## Motion

- Selection: the line and rings move to the new earthquake in 200 ms. A new earthquake: its dot appears with one ring, once.
- Changing the period: dots fade in 200 ms. Nothing moves on page load or while scrolling.
- With reduced motion, everything changes at once.
- Buttons and rows change colour in 120 ms. Waiting buttons turn a small ring, loading places fade slowly.

## Words

- Whole words: "16 km south of Nyaungdon", not "16 km S". Myanmar time, always.
- When USGS names no place, describe it from the nearest large city.
- Say what is known: "3 people told USGS they felt it", not "felt by 3 people".
- Never promise safety or a warning. The footer says it is not a warning service.
- Say when USGS was last read, and that a new earthquake can take a while to appear.
- Errors say what failed and what to do. If USGS cannot be reached, show the saved data with its date.

## States every part needs

The [design page](src/app/[site]/design/page.tsx), at `/design`, shows every shared part in every state. Add new parts there first.

Default, pointer over, keyboard focus, pressed or selected, waiting, off. Regions with data also need loading, empty and error. Loading keeps the space of what is coming, so nothing jumps.

- Waiting keeps the label, the width and the keyboard focus.
- An old list is always shown with the time it was saved, never as if it were live.
- Safety advice in a language appears only after a native reader has approved every line.
- Notifications say what happened, where and when, with the time of the clock, because they can be read much later. Their page says that they come after the shaking.
- In the app, "Country" stands at the top of every screen that is not about one earthquake.
- In the app, a list field opens a sheet from below, at the current choice. With the keyboard open, the first touch already chooses.
- Off is never shown by colour alone: a dashed edge, no underline, or a flat fill.
- An error uses an icon and words, never red. Here red means an earthquake.
- In high contrast mode the selected option uses the system highlight, and depth dots keep their colours.
