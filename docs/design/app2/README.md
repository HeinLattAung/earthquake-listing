# Android app 1.1: new look and intro

Three drafts from 2026-12-28. **The user chose B, the map first.** It is built in cobalt, with the table of C. Open `open-me.html`; it needs no server. `node build.mjs` makes it again from the other files.

- **A. Below the ground:** the headline stands above the ground line, and the earthquakes hang below it at their depth, from south to north.
- **B. Map first:** the country fills the screen, and the headline lies on top in a sheet.

- **C. Little planet**: the user asked for something more creative. The country is a small world, south to north along its curve. Towns stand on it, the sky follows the time of day there, and the earthquakes glow in the layers below at their depth. Drag to turn it. A touch on an earthquake sends its wave up to the towns, which sway a little and never break. After a strong earthquake it is red, still, and without play.

Below the picture is a table: size, place, depth and when. The user asked for one. Its rows are layers of earth, warmer on the way down, and a touch on Size, Depth or When sorts it. At the bottom is the way to all earthquakes since 1900.

For the 243 countries, C needs towns that draw themselves: a few sets of buildings, trees, hills and coast, chosen from the data of each country. Only well-known ones get landmarks of their own.

In all three, every row has a small version of the app icon: the line is the ground, the dot is this earthquake with its depth and size.

## Colour themes of A and B

Cobalt (recommended), violet, forest, daylight and teal as now, in `themes.js`. The user asked for new colours on 2026-12-28. Red stays free for a strong earthquake. `node check-contrast.mjs` checks every text and dot. The website keeps its colours until the user decides; the app icon would follow the theme.

## The intro

1.7 seconds in A and B, 2.3 in C, from the icon to the first screen: a shock, the line trembles, and the dot becomes the latest earthquake. The list loads meanwhile.

- A touch skips it.
- It does not play after a notification was touched, while a strong earthquake has the headline, or when the phone is set to less motion.
