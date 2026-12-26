import { join } from "node:path";
import sharp from "sharp";

const FONTS = join(process.cwd(), "src/data/fonts");
const WIDTH = 700;

type Style = { size: number; isStrong: boolean; colour: string };

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

const draw = (text: string, { size, isStrong, colour }: Style, file: string) =>
  sharp({
    text: {
      text: `<span foreground="${colour}">${escape(text)}</span>`,
      font: `Noto Sans Myanmar, Archivo ${isStrong ? "SemiBold " : ""}${size}`,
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

/**
 * ImageResponse puts Burmese letters one after another and does not stack them, so words are wrong.
 * sharp has a text engine that knows how. It gives a picture of the text.
 */
export async function drawBurmese(text: string, style: Style) {
  if (!text) return null;
  // A font stays known after its first use. This one is for the towns without a Burmese name.
  latin ??= Promise.all([400, 600].map((weight) => draw("a", style, `archivo-latin-${weight}.ttf`)));
  await latin;
  const { data, info } = await draw(text, style, "noto-sans-myanmar.ttf");
  return { src: `data:image/png;base64,${data.toString("base64")}`, width: info.width, height: info.height };
}
