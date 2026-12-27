import type { Borders } from "../../core/zone.ts";
import { createList } from "../../data/earthquake-list.ts";
import type { HistoryFile } from "../../data/history.ts";
import borders from "./borders.json" with { type: "json" };
import history from "./history.json" with { type: "json" };
import { THAILAND } from "./region.ts";

// TypeScript reads lists in JSON as number[], not as pairs. The files are written by our own scripts.
export const THAILAND_LIST = createList(THAILAND, borders as unknown as Borders, history as unknown as HistoryFile);
