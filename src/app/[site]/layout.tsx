import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import { preload } from "react-dom";
import { KeepAlerts } from "../../features/alerts/keep-alerts.tsx";
import { earlyScript } from "../../features/early-touches/early-script.ts";
import { EarlyTouches } from "../../features/early-touches/early-touches.tsx";
import { RegionPage } from "../../features/regions/region-page.tsx";
import { allSites, siteOf, type SiteParams } from "../../regions/sites.ts";
import { CHOSEN_SITE } from "../../words/chosen-site.ts";
import { type Lang, pathIn } from "../../words/langs.ts";
import "../globals.css";

// Next.js downloads it when it builds and serves it from our own site. Place names only have plain letters.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });
/** Only the letters of one language, in the weights we use. globals.css has the rest. */
const FONTS: Partial<Record<Lang, string>> = {
  my: "/fonts/noto-sans-myanmar-1.woff2",
  th: "/fonts/noto-sans-thai-1.woff2",
};

const EARLY_SCRIPT = earlyScript(CHOSEN_SITE);

type Props = { children: ReactNode; params: Promise<SiteParams> };

/** English has no language in its address. next.config.ts sends "/history" here as "/en/history". */
export const generateStaticParams = () => allSites();
export const dynamicParams = false;

// Vercel gives the address of the live site. Links to preview images need it.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, region, t } = await siteOf(params);
  const { site } = t;
  return {
    metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
    title: { default: site.name, template: site.titles },
    description: site.description,
    manifest: pathIn({ lang, region: region.id }, "/manifest.webmanifest"),
    appleWebApp: { title: site.name },
  };
}

export const viewport: Viewport = { viewportFit: "cover" };

export default async function Layout({ children, params }: Props) {
  const { lang, region } = await siteOf(params);
  // Early, so the text does not move when it arrives. English pages do not need it.
  const font = FONTS[lang];
  if (font) preload(font, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang={lang} className={archivo.variable}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: EARLY_SCRIPT }} />
        <RegionPage id={region.id} lang={lang}>
          {children}
          <KeepAlerts />
          <EarlyTouches />
        </RegionPage>
      </body>
    </html>
  );
}
