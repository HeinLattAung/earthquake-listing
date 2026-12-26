import type { Earthquake } from "../../core/earthquake.ts";
import { type Lang, pathIn } from "../../words/words.ts";

export const quakePath = (lang: Lang, { id }: Pick<Earthquake, "id">) => pathIn(lang, `/earthquake/${id}`);
