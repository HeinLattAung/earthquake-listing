import type { Metadata } from "next";
import { SiteFooter } from "../../../components/site-footer.tsx";
import { SiteHeader } from "../../../components/site-header.tsx";
import { AlertsScreen } from "../../../features/alerts/alerts-screen.tsx";
import { siteOf, type SiteParams } from "../../../regions/sites.ts";
import { alternatesOf } from "../../../words/langs.ts";

type Props = { params: Promise<SiteParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = await siteOf(params);
  const { page: title, description } = site.t.alerts;
  return { title, description, alternates: alternatesOf(site, "/notifications"), openGraph: { title, description } };
}

export default function NotificationsPage() {
  return (
    <>
      <SiteHeader path="/notifications" />
      <main id="content">
        <AlertsScreen />
      </main>
      <SiteFooter />
    </>
  );
}
