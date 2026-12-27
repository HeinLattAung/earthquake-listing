import { join } from "node:path";
import sharp from "sharp";
import { phrasesOf } from "../../../../words/phrases.ts";

// A Mac would take its own fonts instead of our files. This way a picture is the same here and online.
process.env.PANGOCAIRO_BACKEND = "fontconfig";

const FONTS = join(process.cwd(), "src/data/fonts");
const WIDTH = 700;
/** The name of the font, and its file for each weight. The Burmese file has all weights. */
const LETTERS = {
  my: { font: "Noto Sans Myanmar", files: { 400: "noto-sans-myanmar.ttf", 600: "noto-sans-myanmar.ttf" } },
  th: { font: "Noto Sans Thai", files: { 400: "noto-sans-thai-400.ttf", 600: "noto-sans-thai-600.ttf" } },
};
export type DrawnLang = keyof typeof LETTERS;

type Style = { size: number; isStrong: boolean; colour: string };

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

const draw = (text: string, { size, isStrong, colour }: Style, font: string, file: string) =>
  sharp({
    text: {
      text: `<span foreground="${colour}">${escape(text)}</span>`,
      font: `${font}, Archivo ${isStrong ? "SemiBold " : ""}${size}`,
      fontfile: join(FONTS, file),
      width: WIDTH,
      dpi: 72,
      wrap: "word",
      rgba: true,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });

let latin: Promise<unknown> | undefined;

/** It only breaks lines at spaces, and Thai has few. A space without a width marks the other places. */
const breakable = (text: string) =>
  phrasesOf(text)
    ?.map((each) => each.text + (each.hasSpace ? " " : "\u200b"))
    .join("") ?? text;

/**
 * ImageResponse puts Burmese and Thai letters one after another and does not stack them, so words are wrong.
 * sharp has a text engine that knows how. It gives a picture of the text.
 */
export async function drawLetters(lang: DrawnLang, text: string, style: Style) {
  if (!text) return null;
  // A font stays known after its first use. This one is for the towns with only a Latin name, and for numbers.
  latin ??= Promise.all([400, 600].map((weight) => draw("a", style, "Archivo", `archivo-latin-${weight}.ttf`)));
  await latin;
  const { font, files } = LETTERS[lang];
  const { data, info } = await draw(breakable(text), style, font, files[style.isStrong ? 600 : 400]);
  return { src: `data:image/png;base64,${data.toString("base64")}`, width: info.width, height: info.height };
}
