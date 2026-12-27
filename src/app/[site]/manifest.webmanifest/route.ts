import { allSites, siteOf, type SiteParams } from "../../../regions/sites.ts";
import { pathIn } from "../../../words/langs.ts";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => allSites();

/** For "Add to Home Screen". An iPhone only allows notifications from a site that was added there. */
export async function GET(_: Request, { params }: { params: Promise<SiteParams> }) {
  const { lang, region, t } = await siteOf(params);
  const { site } = t;
  /** One app for each country, whatever its language. */
  const home = pathIn({ lang: "en", region: region.id }, "/");
  return Response.json(
    {
      id: home,
      name: site.name,
      short_name: site.name,
      description: site.description,
      lang,
      // "/" alone opens the country of the visitor, but this is the app of one country.
      start_url: pathIn({ lang, region: region.id }, "/") + (home === "/" && lang === "en" ? "?start" : ""),
      scope: home,
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#ffffff",
      icons: [192, 512].flatMap((size) =>
        ["any", "maskable"].map((purpose) => ({
          src: `/icon-${size}.png`,
          sizes: `${size}x${size}`,
          type: "image/png",
          purpose,
        })),
      ),
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
