import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { SiteFooter } from "../../../components/site-footer.tsx";
import { SiteHeader } from "../../../components/site-header.tsx";
import { Button } from "../../../components/ui/button.tsx";
import { Choice } from "../../../components/ui/choice.tsx";
import { SelectField, TextField } from "../../../components/ui/field.tsx";
import { Notice } from "../../../components/ui/notice.tsx";
import { between } from "../../../core/catalogue.ts";
import { DAY, type Earthquake } from "../../../core/earthquake.ts";
import { findHeadline } from "../../../core/headline.ts";
import { MYANMAR_LIST } from "../../../regions/myanmar/list.ts";
import { MYANMAR } from "../../../regions/myanmar/region.ts";
import { siteOf, type SiteParams } from "../../../regions/sites.ts";
import { Depth, DepthLegend } from "../../../features/earthquake/depth.tsx";
import { Headline } from "../../../features/earthquake/headline.tsx";
import { QuakeList, QuakeListFailed, QuakeListLoading } from "../../../features/earthquake/quake-list.tsx";
import { SelectableList, TownSearch, WaitingButton } from "./live.tsx";

export const metadata: Metadata = { title: "Design parts", robots: { index: false } };

const { saved } = MYANMAR_LIST;
const mandalay = saved.find((quake) => quake.id === "us7000pn9s")!;
const latest = saved[0]!;
const yangon = MYANMAR.cities.find((city) => city.name === "Yangon")!;

// Real earthquakes that test the row: usual, offshore, at a border, and the longest place name.
const samples: Earthquake[] = [
  latest,
  saved.find((quake) => quake.zone === "offshore")!,
  saved.find((quake) => quake.nearBorder)!,
  saved.reduce((longest, quake) => (quake.place.length > longest.place.length ? quake : longest)),
];

const COLOURS = [
  "page",
  "land",
  "ink",
  "soft",
  "line",
  "control",
  "hover",
  "press",
  "selected",
  "selected-soft",
  "shallow",
  "middle",
  "deep",
];
const ALARM_COLOURS = ["page", "ink", "soft", "line", "control", "hover", "press", "selected-soft"];
const TYPE = [
  ["type-headline-strong", "Strong headline", "Magnitude 7.7", "ပြင်းအား ၇.၇"],
  ["type-headline", "Headline", "Magnitude 4.6", "ပြင်းအား ၄.၆"],
  ["type-section", "Section title", "Under the surface", "မြေအောက်"],
  ["type-title", "Selected earthquake", "Near Mandalay", "မန္တလေးအနီး"],
  ["type-list", "List title, magnitude", "Latest 4.6", "နောက်ဆုံး ၄.၆"],
  ["type-lead", "Lead", "7 days ago", "လွန်ခဲ့သော ၇ ရက်"],
  ["type-body", "Text", "16 km south of Nyaungdon", "ညောင်တုန်းမြို့တောင်ဘက်"],
  ["type-small", "Small text", "54 km from Yangon", "ရန်ကုန်မှ ၅၄ ကီလိုမီတာ"],
  ["type-plot", "Plot label", "Naypyidaw", "နေပြည်တော်"],
] as const;
const PERIODS = [
  { value: "1y", label: "1 year" },
  { value: "10y", label: "10 years" },
  { value: "all", label: "Since 1900" },
];

/** For us. One copy is enough, with the parts of Myanmar. */
export default async function DesignPage({ params }: { params: Promise<SiteParams> }) {
  if ((await siteOf(params)).region !== MYANMAR) notFound();
  return (
    <>
      <SiteHeader path="/design" />
      <main id="content" className="pb-14">
        <div className="wrap">
          <h1 className="type-headline pt-4">Design parts</h1>
          <p className="type-lead mt-3 max-w-[62ch] text-soft">
            Every shared part in every state. The rules are in DESIGN.md. Held states are labelled; everything also
            works for real.
          </p>

          <Section title="Colour">
            <Swatches names={COLOURS} />
            <div className="surface-underground -mx-4 mt-6 p-4">
              <p className="mb-3 font-strong">Underground</p>
              <Swatches names={COLOURS} />
            </div>
            <div className="surface-alarm -mx-4 p-4">
              <p className="mb-3 font-strong">After a strong earthquake</p>
              <Swatches names={ALARM_COLOURS} />
            </div>
          </Section>

          <Section title="Type">
            <dl className="grid gap-5">
              {TYPE.map(([style, use, english, burmese]) => (
                <div key={style} className="grid items-baseline gap-x-8 md:grid-cols-[11rem_1fr_1fr]">
                  <dt className="type-small text-soft">{use}</dt>
                  <dd className={`${style} min-w-0`}>{english}</dd>
                  <dd className={`${style} min-w-0`} lang="my">
                    {burmese}
                  </dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section title="Button">
            <Buttons />
            <div className="surface-underground -mx-4 mt-6 p-4">
              <Buttons />
            </div>
            <div className="surface-alarm -mx-4 p-4">
              <Buttons />
            </div>
            <div className="mt-6">
              <State name="Try it: waits 2 seconds">
                <WaitingButton />
              </State>
            </div>
          </Section>

          <Section title="Choice">
            <div className="grid gap-6 md:grid-cols-2">
              <State name="Works with arrow keys">
                <Choice label="Period" name="period" options={PERIODS} defaultValue="10y" />
              </State>
              <State name="One option off">
                <Choice
                  label="Period, one off"
                  name="period-off"
                  options={PERIODS.map((option) => ({ ...option, isDisabled: option.value === "all" }))}
                  defaultValue="1y"
                />
              </State>
            </div>
          </Section>

          <Section title="Fields">
            <Fields name="light" />
            <div className="surface-underground -mx-4 mt-6 p-4">
              <Fields name="underground" />
            </div>
            <div className="surface-alarm -mx-4 p-4">
              <SelectField label="Your city" isInline className="max-w-72" defaultValue="Yangon">
                <Cities />
              </SelectField>
            </div>
          </Section>

          <Section title="Messages">
            <div className="grid gap-6">
              <Notice title="Live data is not available">
                USGS cannot be reached. This list was saved on 26 December 2026 at 12:49.
              </Notice>
              {/* Announced by screen readers as soon as the page opens, as a real problem would be. */}
              <Notice
                kind="problem"
                title="The earthquakes could not be loaded"
                action={<Button kind="outline">Try again</Button>}
              >
                Check your connection, then try again.
              </Notice>
            </div>
          </Section>

          <Section title="Depth">
            <div className="grid gap-6 md:grid-cols-2">
              <DepthLegend />
              <div className="grid justify-items-start gap-1">
                {[10, 50, 107, null].map((depth) => (
                  <span key={depth}>
                    <Depth depth={depth} />
                  </span>
                ))}
              </div>
            </div>
          </Section>

          <Section title="Earthquake list">
            <div className="grid gap-9 md:grid-cols-2 md:gap-16">
              <SelectableList title="Select a row" quakes={samples} city={yangon} />
              <QuakeListLoading title="Loading" rows={4} />
              <QuakeList
                title="Empty"
                quakes={[]}
                empty={
                  <Notice title="No earthquakes match" action={<Button kind="outline">Show all depths</Button>}>
                    USGS lists none deeper than 70 km in this period.
                  </Notice>
                }
              />
              <QuakeListFailed title="Failed" action={<Button kind="outline">Try again</Button>} />
            </div>
            <div className="surface-underground -mx-4 mt-9 p-4 md:p-6">
              <SelectableList title="On the underground surface" quakes={samples} city={yangon} />
            </div>
          </Section>

          <h2 className="type-section mt-14 border-t border-line py-8">Headline</h2>
        </div>

        <Example quakesUntil={mandalay.time + 480} />
        <Example quakesUntil={mandalay.time + DAY} />
        <Example quakesUntil={latest.time + 7 * DAY} />
      </main>
      <SiteFooter />
    </>
  );
}

function Example({ quakesUntil: now }: { quakesUntil: number }) {
  const headline = findHeadline(between(saved, 0, now), now)!;
  return (
    <div className="border-t border-line">
      <Headline
        headline={headline}
        now={now}
        aside={
          <SelectField label="Your city" isInline className="max-w-72" defaultValue="Yangon">
            <Cities />
          </SelectField>
        }
      />
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-14 border-t border-line pt-8">
      <h2 className="type-section mb-6">{title}</h2>
      {children}
    </section>
  );
}

function State({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <p className="type-small mb-2 text-soft">{name}</p>
      {children}
    </div>
  );
}

function Swatches({ names }: { names: string[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3">
      {names.map((name) => (
        <li key={name} className="type-small">
          <span
            className="mb-1 block h-11 border border-control"
            style={{ background: `var(--${name})` } as CSSProperties}
          />
          {name}
        </li>
      ))}
    </ul>
  );
}

function Buttons() {
  return (
    <div className="grid gap-5">
      {(["main", "outline", "text"] as const).map((kind) => (
        <div key={kind} className="grid grid-cols-2 gap-x-8 gap-y-4 md:flex md:flex-wrap">
          <State name="Default">
            <Button kind={kind}>Try again</Button>
          </State>
          <State name="Pointer over">
            <Button kind={kind} data-show="hover">
              Try again
            </Button>
          </State>
          <State name="Keyboard focus">
            <Button kind={kind} data-show="focus">
              Try again
            </Button>
          </State>
          <State name="Pressed">
            <Button kind={kind} data-show="active">
              Try again
            </Button>
          </State>
          <State name="Waiting">
            <Button kind={kind} isWaiting>
              Try again
            </Button>
          </State>
          <State name="Off">
            <Button kind={kind} disabled>
              Try again
            </Button>
          </State>
        </div>
      ))}
    </div>
  );
}

function Fields({ name }: { name: string }) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      <SelectField label="Your city" defaultValue="Yangon" hint="Saved on this device only.">
        <Cities />
      </SelectField>
      <SelectField label="Your city, focus" data-show="focus">
        <option value="">Choose</option>
        <Cities />
      </SelectField>
      <SelectField label="Your city, off" disabled>
        <option>Yangon</option>
      </SelectField>
      <TextField label="Place" name={`${name}-place`} placeholder="Mandalay…" hint="A town or region." />
      <TextField
        label="From year"
        name={`${name}-year`}
        inputMode="numeric"
        defaultValue="1850"
        error="The list starts in 1900. Enter 1900 or later."
      />
      <TextField label="Place, off" name={`${name}-off`} defaultValue="Mandalay" disabled />
      <TownSearch names={MYANMAR.cities.map((city) => city.name)} />
    </div>
  );
}

function Cities() {
  return MYANMAR.cities.map((city) => <option key={city.name}>{city.name}</option>);
}
