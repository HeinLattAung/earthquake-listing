import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import { preload } from "react-dom";
import { LangProvider } from "../../components/words.tsx";
import { type Lang, LANGS, wordsFor } from "../../words/words.ts";
import "../globals.css";

// Next.js downloads it when it builds and serves it from our own site. Place names only have plain letters.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });
/** Only the letters of Burmese, in the weights we use. globals.css has the rest. */
const BURMESE_FONT = "/fonts/noto-sans-myanmar-1.woff2";

type Props = { children: ReactNode; params: Promise<{ lang: string }> };

/** English has no language in its address. next.config.ts sends "/history" here as "/en/history". */
export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));
export const dynamicParams = false;

// Vercel gives the address of the live site. Links to preview images need it.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { site } = wordsFor((await params).lang as Lang);
  return {
    metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
    title: { default: site.name, template: site.titles },
    description: site.description,
  };
}

export const viewport: Viewport = { viewportFit: "cover" };

export default async function Layout({ children, params }: Props) {
  const lang = (await params).lang as Lang;
  // Early, so the text does not move when it arrives. English pages do not need it.
  if (lang === "my") preload(BURMESE_FONT, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang={lang} className={archivo.variable}>
      <body>
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
