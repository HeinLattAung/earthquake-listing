import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteOf, type SiteParams } from "../../../regions/sites.ts";

/** Any other address. It gives our own "not found" page, in the right language. */
export async function generateMetadata({ params }: { params: Promise<SiteParams> }): Promise<Metadata> {
  const { t } = await siteOf(params);
  return { title: t.missing.pageTitle };
}

export default function Missing() {
  notFound();
}
