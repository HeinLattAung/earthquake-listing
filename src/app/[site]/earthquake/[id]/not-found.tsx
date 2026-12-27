import { MissingQuake } from "../../../../components/missing-page.tsx";
import { liveRegions } from "../../../../regions/lists.ts";

/** Next.js does not say here which country it is. The page has just asked for the list, so that one knows how it went. */
export default function EarthquakeNotFound() {
  return <MissingQuake live={liveRegions()} />;
}
