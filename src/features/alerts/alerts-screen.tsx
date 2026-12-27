"use client";

import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { Phrases } from "../../components/phrases.tsx";
import { Button } from "../../components/ui/button.tsx";
import { Choice } from "../../components/ui/choice.tsx";
import { Notice } from "../../components/ui/notice.tsx";
import { SearchField } from "../../components/ui/search-field.tsx";
import { useRegion, useWords } from "../../components/words.tsx";
import { ALERT_MAGNITUDES, ALERT_RADII, type AlertChoice, FIRST_CHOICE } from "../../core/alerts.ts";
import { findTowns } from "../../core/find-towns.ts";
import { askStatus, LATE_AFTER } from "../../data/alerts.ts";
import { chooseCity, useCity } from "../earthquake/use-city.ts";
import { readSupport } from "./browser.ts";
import { turnOff, turnOn } from "./change-alerts.ts";
import { useSaved } from "./saved.ts";

/** Someone can allow notifications in another window and come back. */
function watchFocus(listener: () => void) {
  addEventListener("focus", listener);
  return () => removeEventListener("focus", listener);
}

export function AlertsScreen() {
  const t = useWords();
  const region = useRegion();
  const { towns } = region;
  const { alerts } = t;
  /** Null until the page runs in the browser. */
  const support = useSyncExternalStore(watchFocus, readSupport, () => null);
  const saved = useSaved();
  const yourCity = useCity();
  const [changes, setChanges] = useState<Partial<AlertChoice>>({});
  const [status, setStatus] = useState<"idle" | "waiting" | "failed">("idle");
  const isLate = useIsLate();

  const isOn = saved !== null && support === "yes";
  // One device has one choice, and it can be for another country.
  const isElsewhere = saved !== null && saved.region !== region.id;
  const before = saved && !isElsewhere ? saved : { ...FIRST_CHOICE, town: yourCity?.name ?? "" };
  const choice: AlertChoice = { ...before, ...changes };
  const town = towns.find(({ name }) => name === choice.town);
  const hasChanged =
    isElsewhere ||
    choice.town !== before.town ||
    choice.radius !== before.radius ||
    choice.magnitude !== before.magnitude;

  async function run(work: () => Promise<void>) {
    setStatus("waiting");
    try {
      await work();
      setChanges({});
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  }
  const start = () =>
    run(async () => {
      // First, because Safari only asks directly after a touch.
      const permission = await Notification.requestPermission();
      if (permission !== "granted" || !town) return;
      const { latitude, longitude } = town;
      await turnOn({ ...choice, latitude, longitude, region: region.id, lang: t.lang });
    });

  return (
    <div className="wrap pb-14">
      <h1 className="type-headline max-w-[15em] pt-3 md:pt-6">
        <Phrases>{alerts.heading}</Phrases>
      </h1>
      <div className="type-lead mt-3.5 max-w-[62ch] text-soft">
        <p>
          <Phrases>{alerts.text}</Phrases>
        </p>
        <p className="mt-2 font-strong text-ink">
          <Phrases>{alerts.notAWarning}</Phrases>
        </p>
      </div>

      <div className="mt-6 grid gap-5 empty:hidden">
        {isLate && <Notice title={alerts.late}>{alerts.lateText}</Notice>}
        {support === "refused" && <Notice title={alerts.refused}>{alerts.refusedText}</Notice>}
        {support === "no" && <Notice title={alerts.cannot}>{alerts.cannotText}</Notice>}
        {support === "iphone" && (
          <Notice title={alerts.iphone}>
            {alerts.iphoneText}
            {alerts.iphoneSteps.map((step, i) => (
              <span key={step} className="mt-1 block">
                {t.plain(i + 1)}. {step}
              </span>
            ))}
          </Notice>
        )}
        {isOn && (
          <Notice
            title={alerts.on}
            action={
              <Button kind="outline" isOff={status === "waiting"} onClick={() => run(turnOff)}>
                {alerts.turnOff}
              </Button>
            }
          >
            {isElsewhere
              ? alerts.elsewhere({ ...saved, name: saved.town })
              : alerts.choice(saved.radius, saved.magnitude, { ...saved, name: saved.town })}
          </Notice>
        )}
      </div>

      {(support === "yes" || support === null) && (
        <div className="mt-6 grid justify-items-start gap-5">
          <SearchField
            className="w-full md:w-80"
            label={alerts.town}
            listLabel={t.history.suggestions}
            placeholder={t.near.typeTown}
            value={town ? t.town(town.name) : ""}
            suggest={(text) => findTowns(towns, text, 6, t.town).map(({ name }) => t.town(name))}
            noMatch={t.history.noTown}
            onChoose={(chosen) => {
              const name = towns.find((each) => t.town(each.name) === chosen)?.name ?? "";
              // Also "Your city" on the other pages.
              if (name) chooseCity(region, name);
              setChanges({ ...changes, town: name });
            }}
          />
          <Labelled text={alerts.radius}>
            <Choice
              label={alerts.radius}
              name="radius"
              options={ALERT_RADII.map((value) => ({ value: String(value), label: alerts.radii(value) }))}
              value={String(choice.radius)}
              onChange={(value) =>
                setChanges({ ...changes, radius: ALERT_RADII.find((each) => String(each) === value)! })
              }
            />
          </Labelled>
          <Labelled text={alerts.magnitude}>
            <Choice
              label={alerts.magnitude}
              name="magnitude"
              options={ALERT_MAGNITUDES.map((value) => ({ value: String(value), label: t.history.orMore(value) }))}
              value={String(choice.magnitude)}
              onChange={(value) =>
                setChanges({ ...changes, magnitude: ALERT_MAGNITUDES.find((each) => String(each) === value)! })
              }
            />
          </Labelled>
          {(!isOn || hasChanged) && (
            <Button isWaiting={status === "waiting"} isOff={!town || support === null} onClick={start}>
              {isOn ? alerts.save : alerts.turnOn}
            </Button>
          )}
          {status === "failed" && (
            <Notice kind="problem" title={alerts.failed} className="w-full">
              {alerts.failedText}
            </Notice>
          )}
        </div>
      )}
      <p className="type-small mt-6 max-w-[62ch] text-soft">
        <Phrases>{alerts.privacy}</Phrases>
      </p>
    </div>
  );
}

function Labelled({ text, children }: { text: string; children: ReactNode }) {
  return (
    <div className="grid w-full gap-1">
      {/* The group of radio buttons has the same name for screen readers. */}
      <span aria-hidden className="font-strong">
        {text}
      </span>
      {children}
    </div>
  );
}

/** True when the server answers but has not read USGS for a while. */
function useIsLate() {
  const [isLate, setIsLate] = useState(false);
  useEffect(() => {
    askStatus()
      .then(({ checkedAt }) => setIsLate(Date.now() / 1000 - checkedAt > LATE_AFTER))
      .catch(() => {});
  }, []);
  return isLate;
}
