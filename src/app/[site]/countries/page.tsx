import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter } from "../../../components/site-footer.tsx";
import { SiteHeader } from "../../../components/site-header.tsx";
import { CountryList } from "../../../features/countries/country-list.tsx";
import { siteOf, type SiteParams } from "../../../regions/sites.ts";
import { BRAND } from "../../../words/brand.ts";
import countries from "../../../regions/world/index.json" with { type: "json" };

type Props = { params: Promise<SiteParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t } = await siteOf(params);
  const { title, description } = t.countries;
  // The same list from every country. Search engines should only know one.
  return {
    // Without the name of the country that the visitor comes from.
    title: { absolute: `${title}, ${BRAND}` },
    description,
    alternates: { canonical: "/countries" },
    openGraph: { siteName: BRAND, title, description },
  };
}

/** Under the name of the country that the visitor comes from. */
export default async function CountriesPage({ params }: Props) {
  const { lang, t } = await siteOf(params);
  // Nearly every country is only in English, so the list is too.
  if (lang !== "en") notFound();
  return (
    <>
      <SiteHeader path="/countries" />
      <main id="content" className="wrap pt-4 pb-14 md:pt-10">
        <h1 className="type-headline">{t.countries.title}</h1>
        <p className="type-lead mt-3.5 max-w-[62ch] text-soft">{t.countries.text(countries.length)}</p>
        <CountryList countries={countries} />
        <p className="type-small mt-10 max-w-[80ch] text-soft">{t.countries.borders}</p>
      </main>
      <SiteFooter />
    </>
  );
}
