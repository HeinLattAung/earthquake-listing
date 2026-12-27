import type { Earthquake } from "./earthquake.ts";

/** Only USGS asks people. People could not report to USGS before about 2000. There, silence says nothing. */
const REPORTS_SINCE = Date.UTC(2000, 0, 1) / 1000;

export const couldReport = ({ time, source }: Earthquake) => !source && time >= REPORTS_SINCE;
