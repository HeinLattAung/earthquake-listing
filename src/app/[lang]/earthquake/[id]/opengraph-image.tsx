import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { depthKind } from "../../../../core/depth.ts";
import { findEarthquake } from "../../../../data/find-earthquake.ts";
import land from "../../../../data/land.json" with { type: "json" };
import { type Lang, wordsFor } from "../../../../words/words.ts";
import { drawBurmese } from "./draw-burmese.ts";

const size = { width: 1200, height: 630 };

type Params = Promise<{ lang: Lang; id: string }>;

export async function generateImageMetadata({ params }: { params: Params }) {
  const { page } = wordsFor((await params).lang);
  return [{ id: "map", alt: page.imageAlt, size, contentType: "image/png" }];
}

// The same values as in globals.css, which this image cannot read.
const COLOURS = { page: "#ffffff", land: "#dde7df", ink: "#17262e", soft: "#53636b" };
const DEPTHS = { shallow: "#b3263a", middle: "#a86a00", deep: "#1f6f78" };

const font = (weight: 400 | 600) => readFile(join(process.cwd(), `src/data/fonts/archivo-latin-${weight}.ttf`));

/** The picture that Facebook and chat apps show with a link. */
export default async function Image({ params }: { params: Params }) {
  const { lang, id } = await params;
  const t = wordsFor(lang);
  const [{ quake }, regular, strong] = await Promise.all([findEarthquake(id), font(400), font(600)]);
  const title = quake ? t.describeQuake(quake) : t.page.notFound;
  const facts = quake && [t.formatTime(quake.time), quake.depth !== null && t.depthOf(quake.depth)].filter(Boolean);
  const texts = { name: t.site.name, title, facts: facts?.join(lang === "my" ? "၊ " : ", ") ?? "" };
  const scale = 29;
  const place = quake && {
    x: (quake.longitude - 92) * scale * 0.945,
    y: (28.8 - quake.latitude) * scale,
    r: 8 + 3 * 1.6 ** (quake.magnitude - 4),
    colour: quake.depth === null ? COLOURS.soft : DEPTHS[depthKind(quake.depth)],
  };

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: COLOURS.page,
        color: COLOURS.ink,
        fontFamily: "Archivo",
      }}
    >
      {lang === "my" ? <BurmeseTexts images={await drawTexts(texts)} /> : <Texts {...texts} />}
      <svg width="336" height="566" viewBox="-40 0 336 566" style={{ marginTop: 32, marginLeft: 20 }}>
        <path
          d={land.path}
          transform={`matrix(${scale * 0.945} 0 0 ${-scale} ${-92 * scale * 0.945} ${28.8 * scale})`}
          fill={COLOURS.land}
        />
        {place && (
          <circle
            cx={place.x}
            cy={place.y}
            r={place.r}
            fill={place.colour}
            fillOpacity={0.5}
            stroke={place.colour}
            strokeWidth={2}
          />
        )}
        {place && <circle cx={place.x} cy={place.y} r={place.r + 9} fill="none" stroke={COLOURS.ink} strokeWidth={4} />}
      </svg>
    </div>,
    {
      ...size,
      // Apps keep the picture. A corrected magnitude should still reach the next person who shares it.
      headers: { "Cache-Control": "public, max-age=300, s-maxage=300" },
      fonts: [
        { name: "Archivo", data: regular, weight: 400 },
        { name: "Archivo", data: strong, weight: 600 },
      ],
    },
  );
}

const COLUMN = {
  width: 800,
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  padding: "56px 0 56px 64px",
} as const;

type TextsProps = { name: string; title: string; facts: string };

function Texts({ name, title, facts }: TextsProps) {
  return (
    <div style={COLUMN}>
      <div style={{ fontSize: 30, fontWeight: 600 }}>{name}</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 84, fontWeight: 600, lineHeight: 1.04 }}>{title.replace(" km ", "\u00a0km ")}</div>
        <div style={{ fontSize: 34, color: COLOURS.soft, marginTop: 28 }}>{facts}</div>
      </div>
    </div>
  );
}

const drawTexts = ({ name, title, facts }: TextsProps) =>
  Promise.all([
    drawBurmese(name, { size: 30, isStrong: true, colour: COLOURS.ink }),
    drawBurmese(title, { size: 58, isStrong: true, colour: COLOURS.ink }),
    drawBurmese(facts, { size: 30, isStrong: false, colour: COLOURS.soft }),
  ]);

function BurmeseTexts({ images: [name, title, facts] }: { images: Awaited<ReturnType<typeof drawTexts>> }) {
  return (
    <div style={COLUMN}>
      {name && <Picture {...name} />}
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {title && <Picture {...title} />}
        {facts && <Picture {...facts} />}
      </div>
    </div>
  );
}

const Picture = (image: { src: string; width: number; height: number }) => <img alt="" {...image} />;
