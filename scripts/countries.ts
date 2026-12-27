/** Myanmar and Thailand have their own folders. All others come from update-world.ts. */
export type Folder = "myanmar" | "thailand";

/** Codes of Natural Earth. Neighbours are those within 100 km. */
export const COUNTRIES: Record<
  Folder,
  { code: string; neighbours: string[]; area: { west: number; east: number; south: number; north: number } }
> = {
  myanmar: {
    code: "MMR",
    neighbours: ["BGD", "IND", "BTN", "CHN", "LAO", "THA"],
    area: { west: 88, east: 106, south: 5, north: 32 },
  },
  thailand: {
    code: "THA",
    neighbours: ["MMR", "LAO", "KHM", "MYS", "VNM", "CHN"],
    area: { west: 94, east: 109, south: 3, north: 24 },
  },
};

/** The country named after the command: `npm run update-history thailand`. */
export function chosenCountry(): Folder {
  const id = process.argv[2] ?? "myanmar";
  if (!(id in COUNTRIES)) throw new Error(`Choose one of: ${Object.keys(COUNTRIES).join(", ")}`);
  return id as Folder;
}
export const fileOf = (id: Folder, name: string) => new URL(`../src/regions/${id}/${name}`, import.meta.url);
