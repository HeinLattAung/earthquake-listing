import type { Earthquake, Service } from "../core/earthquake.ts";
import type { Region } from "../core/region.ts";
import type { Borders } from "../core/zone.ts";
import { askBmkg } from "./bmkg.ts";
import { askGeonet } from "./geonet.ts";
import { askJma } from "./jma.ts";
import type { Answer } from "./source.ts";
import { askTmd } from "./tmd.ts";

type Official = {
  name: string;
  ask: (signal: AbortSignal, region: Region, borders: Borders, from: number) => Promise<Answer>;
  /** For more about an earthquake: its own page where there is one, or else the latest. */
  page: (quake: Earthquake) => string;
  /** The language of that page. */
  lang: string;
};

/** The official services of countries that we ask next to USGS. */
export const SERVICES: Record<Service, Official> = {
  tmd: { name: "TMD", ask: askTmd, page: () => "https://earthquake.tmd.go.th/inside.html", lang: "th" },
  jma: {
    name: "JMA",
    ask: askJma,
    page: () => "https://www.data.jma.go.jp/multi/quake/index.html?lang=en",
    lang: "en",
  },
  geonet: {
    name: "GeoNet",
    ask: askGeonet,
    page: ({ id }) => `https://www.geonet.org.nz/earthquake/${id}`,
    lang: "en",
  },
  bmkg: {
    name: "BMKG",
    ask: askBmkg,
    page: () => "https://www.bmkg.go.id/gempabumi/gempabumi-dirasakan",
    lang: "id",
  },
};

export const serviceOf = ({ sources }: Region): Service | undefined => sources.find((source) => source !== "usgs");
