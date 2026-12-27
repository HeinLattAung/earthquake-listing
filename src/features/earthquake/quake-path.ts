import type { Earthquake } from "../../core/earthquake.ts";
import { pathIn } from "../../words/langs.ts";
import type { Words } from "../../words/en.ts";

export const quakePath = (t: Pick<Words, "lang" | "region">, { id }: Pick<Earthquake, "id">) =>
  pathIn(t, `/earthquake/${id}`);
