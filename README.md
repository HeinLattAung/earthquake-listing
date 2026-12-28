# Quakes by Country

**Was that an earthquake, where, and how strong?** The latest earthquakes in and near any country, and those since 1900. It began with Myanmar, in Burmese and English.

[Open the site](https://quakesbycountry.vercel.app) · [Burmese](https://quakesbycountry.vercel.app/my) · [Android app](https://github.com/HeinLattAung/myanmarquakes/releases/latest)

![The main screen: the latest earthquake in one sentence, then a map of Myanmar beside a timeline of ten years](docs/images/main.webp)

This is not a warning service. The data comes from USGS, and a new earthquake can take a while to appear there.

## The idea

Myanmar is tall and narrow, and its main fault runs north to south. So the map and the timeline **share one axis**: each earthquake appears twice at the same height, and selecting it draws a line between the two. The vertical trail in 2025 is what followed the magnitude 7.7 earthquake near Mandalay.

Turning the country on its side shows what a flat map hides. In the west, the Indian plate sinks below Myanmar, and the earthquakes go down with it.

![The country seen from the east, with earthquakes down to more than 150 km below it](docs/images/underground.webp)

![Three phone screens: the main screen in Burmese, the 2025 Mandalay earthquake, and the history filtered by town and magnitude](docs/images/phone.webp)

## Decisions

- **One sentence first.** Someone who just felt shaking gets what, where and when before any chart. Choosing a city adds how far away it was.
- **Colour means depth, size means magnitude.** Nothing else on the page uses those colours.
- **Honest words.** The site never says "all clear", writes "at least 42" for estimates, and says that older lists are incomplete.
- **Works when USGS does not.** After 4 seconds without an answer, visitors see the newest list the site has, with a note. An open page catches up by itself.
- **Border instead of place names.** USGS names the nearest town, which may be in another country. Searching for "Myanmar" missed about 3 in 10 earthquakes, so the site checks each position against the border.
- **Light on slow phones.** No map service and no chart library. Our own Burmese font file is 39 KB.
- **For everyone.** Works by keyboard, announces changes to screen readers, respects reduced motion, and has at least 3:1 contrast for every dot.

The rules for every screen are in [DESIGN.md](DESIGN.md), and the way here is in the [roadmap](docs/roadmap.md).

## Built with

Next.js, React, TypeScript and Tailwind CSS. The plots are our own SVG.

```text
src/
  core/        Plain TypeScript, no React: border check, filters, algorithms
  data/        USGS, the services of four countries, and the list of earthquakes
  regions/     Border, map, towns and saved history of every country
  features/    Main screen, earthquake page, history, plots
  components/  Shared interface parts
  words/       All text, in English and Burmese
  app/         Pages
```

`core` may not import from the other folders, and the linter checks it. The algorithms are there because a feature needs them:

| Algorithm                                  | Job                                                |
| ------------------------------------------ | -------------------------------------------------- |
| Hash table, merge step of merge sort       | Join live and saved earthquakes without duplicates |
| Binary search                              | Cut out a period                                   |
| Heap                                       | The strongest earthquakes in a period              |
| Quick select                               | The typical magnitude                              |
| Union-find (Kruskal), breadth-first search | Find which earthquakes followed a strong one       |

## Run it

Needs Node 24 or newer. No keys and no accounts.

```bash
npm install
npm run dev
```

| Command                             | What it does                                                                           |
| ----------------------------------- | -------------------------------------------------------------------------------------- |
| `npm test`                          | Unit tests                                                                             |
| `npm run test:browser`              | Builds the site and tests it in Chrome, desktop and phone, against a stand-in for USGS |
| `npm run lint`, `npm run typecheck` | Code checks                                                                            |
| `npm run update-history`            | Saves the list since 1900 again                                                        |

GitHub runs the tests and code checks on every pull request. `/design` shows every interface part in every state.

## Sources

- Earthquakes: [USGS Earthquake Hazards Program](https://earthquake.usgs.gov), and for their countries [TMD](https://earthquake.tmd.go.th) (Thailand), [JMA](https://www.jma.go.jp) (Japan, edited), [GeoNet](https://www.geonet.org.nz) (New Zealand, CC BY 3.0 NZ) and [BMKG](https://www.bmkg.go.id) (Indonesia)
- Towns: [GeoNames](https://www.geonames.org), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Borders: [Natural Earth](https://www.naturalearthdata.com), public domain
- Fonts: Archivo and Noto Sans Myanmar, under the [Open Font License](src/data/fonts/LICENSE.txt)
