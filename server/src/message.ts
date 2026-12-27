import { describePlace } from "../../src/core/place.ts";
import type { Subscriber } from "../../src/data/alerts.ts";
import type { RawQuake } from "../../src/data/usgs.ts";
import { type Lang, pathIn } from "../../src/words/langs.ts";
import { wordsFor } from "../../src/words/words.ts";
import { countriesAt, isListed, regionOf } from "./countries.ts";

/** `tag` is the same for the same earthquake, so a correction replaces the first message. */
export type Message = { title: string; body: string; tag: string; path: string; lang: Lang };
type Reader = Pick<Subscriber, "region" | "lang" | "town" | "latitude" | "longitude">;

export function messageAbout(quake: RawQuake, reader: Reader): Message {
  const { lang, latitude, longitude } = reader;
  const region = regionOf(reader.region)!;
  const { alerts } = wordsFor(lang, region);
  const town = { name: reader.town, latitude, longitude };
  // The only town this server knows. It is for the few reports that name no place.
  const place = describePlace(quake.place, quake, { ...region, towns: [town], cities: [town] });
  return {
    title: alerts.title(quake, town),
    body: alerts.body({ ...quake, place }),
    tag: quake.id,
    path: pathOf(quake, { lang, region: region.id }),
    lang,
  };
}

/** Its page. When it is too far away for the list of the country, that of another one, or else the newest list. */
function pathOf({ id, magnitude, ...point }: RawQuake, own: { lang: Lang; region: string }): string {
  const at = countriesAt(point);
  if (isListed(own.region, magnitude, at)) return pathIn(own, `/earthquake/${id}`);
  const other = at.find((each) => isListed(each, magnitude, at));
  return other ? pathIn({ lang: "en", region: other }, `/earthquake/${id}`) : pathIn(own, "/");
}

/** The first message shows that it works, and what it cannot do. */
export function welcome({ lang, region }: Reader): Message {
  const { alerts } = wordsFor(lang, regionOf(region)!);
  return {
    title: alerts.on,
    body: alerts.notAWarning,
    tag: "welcome",
    path: pathIn({ lang, region }, "/notifications"),
    lang,
  };
}
