import { MissingPage } from "../../../../components/missing-page.tsx";
import { loadEarthquakes } from "../../../../data/load-earthquakes.ts";

export default async function EarthquakeNotFound() {
  const { isLive } = await loadEarthquakes();
  return <MissingPage what={isLive ? "quake" : "notNow"} />;
}
