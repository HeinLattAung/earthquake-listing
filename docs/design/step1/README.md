# Step 1: three directions

**Chosen on 2026-12-26: [the combined main screen](http://localhost:5201/main.html).** It is A, with "Your city" and the strong headline from B, and the underground view from C. The rules are in [DESIGN.md](../../../DESIGN.md).

Run `node serve.mjs` in this folder, then open [A](http://localhost:5201/a.html), [B](http://localhost:5201/b.html) or [C](http://localhost:5201/c.html). All three use the same real data, saved on 2026-12-26. These are prototypes: the product code starts in step 2.

## What other services do

| Service | Worth learning | Gap we can fill |
| --- | --- | --- |
| USGS | List beside map, magnitude first in each row | Opens on the United States. Abbreviations such as "47 km WNW" |
| GeoNet, New Zealand | Plain words, a strength word such as "Weak", a small country map in each row | The first screen is mostly introduction |
| EMSC LastQuake | "I felt an earthquake" is always in reach, safety tips on the first screen | A cookie dialog covered the page |

The Japan Meteorological Agency map did not finish loading, so it was not studied.

## The directions

| | A. One axis | B. The notice | C. Under the surface |
| --- | --- | --- | --- |
| Idea | Map and timeline share north to south | A public notice. Its colour follows the latest earthquake | The country lies flat and you see below it |
| Answers best | Where and when, and is this normal? | Did something just happen, and how far away? | Why do earthquakes happen here? |
| Type | Archivo | Overpass, from road signs | Instrument Sans |
| Strength | Both questions on one screen. Shows aftershocks | Fastest to understand, strongest on a phone | Most striking |
| Weakness | Needs a moment to learn | Says little on a calm day. Green can look like "safe" | Hides time. Depth is often an estimate, so it can look more exact than it is |

## Recommendation before the choice

**A, with two parts of B:** "Your city" with its distance, and B's stronger headline when a large earthquake has just happened. C's view fits the page of a single earthquake in step 5.

## Checked

Desktop at 1440 pixels, phone at 390, and the browser pane at 686 (A and B) or 954 (C). No sideways scrolling and no console errors at the pane widths. Text contrast in the pairs measured is at least 4.5:1. Not checked yet: screen readers and full keyboard use of the plots.

Problems found and fixed: "7.7" looked like "77" in Overpass, labels covered dots and each other, and the depth lines in C did not match the dots.

Fonts are under the SIL Open Font License; the licences are in `fonts/`.
