/**
 * Writes src/regions/thailand/towns.json: the main town of every province and district,
 * and src/words/th-towns.json: their names in Thai.
 * From GeoNames, under CC BY 4.0. Unpack https://download.geonames.org/export/dump/TH.zip first, then run:
 * node scripts/update-thai-towns.ts TH.txt
 */
import { readFile, writeFile } from "node:fs/promises";
import type { Point } from "../src/core/earthquake.ts";
import { distanceKm } from "../src/core/geo.ts";
import { fileOf } from "./countries.ts";

/** What the data does not have, or has wrong. */
const THAI: Record<string, string> = {
  Bangkok: "กรุงเทพฯ",
  "Chatuchak subdistrict": "แขวงจตุจักร",
  Kantharalak: "กันทรลักษ์",
  "Khet Rop Mueang": "รอบเมือง",
  "Su-ngai Kolok": "สุไหงโก-ลก",
};

const text = await readFile(process.argv[2]!, "utf8");
const all = text.split("\n").map((line) => {
  const field = line.split("\t");
  return {
    name: field[2] ?? "",
    /** The same place in other languages and spellings. */
    others: field[3]?.split(",") ?? [],
    kind: field[7],
    province: field[10] ?? "",
    district: field[11],
    latitude: Number(field[4]),
    longitude: Number(field[5]),
  };
});
const isMain = (kind: string | undefined) => kind === "PPLC" || kind === "PPLA" || kind === "PPLA2";
const main = all
  .filter(({ kind }) => isMain(kind))
  // "Mueang" only says that it is the main town.
  .map((place) => ({ ...place, name: place.name.replace(/^Mueang (?=Nonthaburi$)/, "") }));

// Some districts, like Pai and Hua Hin, have no main town in the data. Then the town with the same name is it.
const codeOf = ({ province, district }: { province: string; district?: string | undefined }) =>
  `${province} ${district}`;
const known = new Set(main.map(codeOf));
const missing = all.filter((place) => place.kind === "ADM2" && !known.has(codeOf(place)));
const added = missing.flatMap((district) => {
  const name = district.name.replace(/^Amphoe /, "");
  const away = (place: Point) => distanceKm(place, district);
  const [town] = all
    // Not by province: the data has Pai in the wrong one.
    .filter(
      (place) =>
        (place.kind === "PPL" || place.kind === "ADM3") && (place.name === name || place.name === `Ban ${name}`),
    )
    .sort((one, other) => away(one) - away(other));
  if (!town || away(town) > 30) console.log(`No town found for ${district.name}`);
  return town && away(town) <= 30 ? [{ ...town, name, kind: "PPLA2" }] : [];
});
const places = [...main, ...added];

const provinces = new Map(places.filter(({ kind }) => kind !== "PPLA2").map(({ province, name }) => [province, name]));
/** "อำเภอ" is a district, "บ้าน" a village and so on. They only say what kind of place it is. */
const KINDS = /^(ที่ว่าการ)?(อำเภอ|กิ่งอำเภอ|จังหวัด|เทศบาลนคร|เทศบาลเมือง|เทศบาลตำบล|ตำบล|เขต)\s*/;
const byName = new Map<string, typeof all>();
for (const place of all) {
  const name = place.name.replace(/^(Amphoe|Changwat|King Amphoe) /, "");
  byName.set(name, [...(byName.get(name) ?? []), place]);
}

/** The spelling that the town and its district use most often. */
function thaiName(place: (typeof all)[number]): string | undefined {
  if (THAI[place.name]) return THAI[place.name];
  const same = [place, ...(byName.get(place.name) ?? []), ...(byName.get(`Mueang ${place.name}`) ?? [])].filter(
    (other) => distanceKm(other, place) < 50,
  );
  const votes = new Map<string, number>();
  for (const { others, kind } of same) {
    for (const other of others) {
      if (!/^[\u0e00-\u0e7f]+$/.test(other)) continue;
      let name = other.replace(KINDS, "");
      // A province and its main district: "เมืองเชียงใหม่" is the town เชียงใหม่.
      if (place.kind !== "PPLA2") name = name.replace(/^เมือง/, "");
      if (!place.name.startsWith("Ban ")) name = name.replace(/^บ้าน/, "");
      votes.set(name, (votes.get(name) ?? 0) + (kind === "ADM2" ? 2 : 1));
    }
  }
  return [...votes].sort(([, a], [, b]) => b - a)[0]?.[0];
}

const thai = new Map<string, string>();
const count = new Map<string, number>();
for (const { name } of places) count.set(name, (count.get(name) ?? 0) + 1);
const towns = new Map<string, string>();
for (const place of places) {
  const { name, kind, province, latitude, longitude } = place;
  // Several districts have the same name. The name must be enough to know which one.
  const isShared = count.get(name)! > 1 && kind === "PPLA2";
  const full = isShared ? `${name}, ${provinces.get(province) ?? "Thailand"}` : name;
  const own = thaiName(place);
  const capital = places.find((other) => other.kind !== "PPLA2" && other.province === province);
  if (own)
    thai.set(full, isShared && capital ? `${own} ${capital.kind === "PPLC" ? "" : "จ."}${thaiName(capital)}` : own);
  else console.log(`No Thai name for ${full}`);
  towns.set(full, JSON.stringify({ name: full, latitude: +latitude.toFixed(2), longitude: +longitude.toFixed(2) }));
}
const rows = [...towns].sort(([a], [b]) => a.localeCompare(b)).map(([, row]) => row);
await writeFile(fileOf("thailand", "towns.json"), `[\n${rows.join(",\n")}\n]\n`);
const names = [...thai].sort(([a], [b]) => a.localeCompare(b));
await writeFile(
  new URL("../src/words/th-towns.json", import.meta.url),
  `{\n${names.map((pair) => pair.map((each) => JSON.stringify(each)).join(": ")).join(",\n")}\n}\n`,
);
console.log(`Saved ${rows.length} towns of ${places.length}`);
