// Writes docs/burmese-safety.md, the list for the native reader, from safety-text.js.
import { writeFile } from "node:fs/promises";
import { AFTER, BEFORE, DURING, PLACES, SAFETY } from "./safety-text.js";

const NAMES = { I: "Red Cross", U: "UNICEF", R: "Ready.gov", E: "ECA" };
let n = 0;
const row = (en, my, from = "") =>
  `| ${++n} | ${en} | ${my} | ${from && from.split(" ").map((key) => NAMES[key]).join(", ")} |`;
const pairs = (list) => list.flatMap(([en, my, enText, myText, from]) => [row(en, my, from), row(enText, myText, from)]);
const part = (title, rows) => `## ${title}\n\n| # | English | Burmese | From |\n| --- | --- | --- | --- |\n${rows.join("\n")}\n`;

await writeFile(
  new URL("../../burmese-safety.md", import.meta.url),
  `# Safety text for a native reader

**Not checked yet. The Burmese safety page must not go live before a native reader has approved every line.** The Burmese was written by Claude.

Please check three things in each line:

1. **Does it say the same as the English?** A wrong or missing "not" could hurt someone.
2. **Would everyone understand it at once,** also a child or a grandparent, while the ground is moving?
3. **Is it what people in Myanmar really say?** Most of all "ဝပ်ပါ။ ကာပါ။ ကိုင်ထားပါ။" If the Red Cross or schools teach other words, those are better.

Write the line number and a better sentence. Lines that are right need no answer.

Two questions the sources do not answer: what should someone on a **motorbike** do, and which **emergency numbers** work in Myanmar today? Please only answer with an official source.

${part("While it shakes", [row(...DURING.title), row(...DURING.lead), ...pairs(DURING.steps), ...pairs([DURING.exception])])}
${part("Somewhere else", pairs(PLACES))}
${part("When it stops", pairs(AFTER))}
${part("Before the next one", pairs(BEFORE))}
${part("Titles and notes", Object.values(SAFETY).map((line) => row(...line)))}`,
);
console.log(`${n} lines`);
