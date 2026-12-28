import BellRing from "lucide-react-native/icons/bell-ring";
import { useEffect, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { ALERT_MAGNITUDES, ALERT_RADII, type AlertChoice, FIRST_CHOICE } from "../../../src/core/alerts.ts";
import { askStatus, LATE_AFTER } from "../../../src/data/alerts.ts";
import { PLAIN, SEA } from "../colours.ts";
import { Button } from "../parts/button.tsx";
import { Choice } from "../parts/choice.tsx";
import { TownField } from "../parts/field.tsx";
import { Labelled } from "../parts/labelled.tsx";
import { Notice } from "../parts/notice.tsx";
import { Screen } from "../parts/screen.tsx";
import { Phrases } from "../parts/text.tsx";
import { useSettings } from "../settings.tsx";
import { useAlerts } from "./use-alerts.tsx";

export function AlertsScreen() {
  const { t, region, city, setCity } = useSettings();
  const { towns } = region;
  const { alerts } = t;
  const { saved, permission, turnOn, turnOff } = useAlerts();
  const [changes, setChanges] = useState<Partial<AlertChoice>>({});
  const [status, setStatus] = useState<"idle" | "waiting" | "failed">("idle");
  const isLate = useIsLate();

  const isOn = saved !== null && permission === "granted";
  // One phone has one choice, and it can be for another country.
  const isElsewhere = saved !== null && saved.region !== region.id;
  const before = saved && !isElsewhere ? saved : { ...FIRST_CHOICE, town: city?.name ?? "" };
  const choice: AlertChoice = { ...before, ...changes };
  const town = towns.find(({ name }) => name === choice.town) ?? null;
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

  return (
    <Screen
      isPage
      isDeep
      top={
        <>
          <View style={styles.bell}>
            <BellRing size={30} color={PLAIN.ink} />
          </View>
          <Phrases kind="headline" accessibilityRole="header">
            {alerts.heading}
          </Phrases>
          <Phrases kind="leadStrong" colour="soft" style={{ marginTop: 12 }}>
            {alerts.text}
          </Phrases>
          <Phrases kind="strong" style={{ marginTop: 12 }}>
            {alerts.notAWarning}
          </Phrases>
        </>
      }
    >
      {isLate && <Notice title={alerts.late}>{alerts.lateText}</Notice>}
      {permission === "none" && <Notice title={alerts.cannotApp}>{alerts.cannotAppText}</Notice>}
      {permission === "refused" && (
        <>
          <Notice title={alerts.refused}>{alerts.refusedText}</Notice>
          <Button kind="outline" isLink style={{ marginTop: 16 }} onPress={() => void Linking.openSettings()}>
            {alerts.settings}
          </Button>
        </>
      )}
      {isOn && (
        <Notice title={alerts.on}>
          {isElsewhere
            ? alerts.elsewhere({ ...saved, name: saved.town })
            : alerts.choice(saved.radius, saved.magnitude, { ...saved, name: saved.town })}
        </Notice>
      )}
      {(permission === "open" || permission === "granted") && (
        <View style={{ gap: 20, marginTop: 20, maxWidth: 480 }}>
          <TownField
            label={alerts.town}
            empty={t.common.choose}
            towns={towns}
            town={town}
            onChoose={(next) => {
              if (!next) return;
              // Also "Your city" on the other screens.
              setCity(next.name);
              setChanges({ ...changes, town: next.name });
            }}
          />
          <Labelled text={alerts.radius}>
            <Choice
              label={alerts.radius}
              options={ALERT_RADII.map((value) => ({ value, label: alerts.radii(value) }))}
              value={choice.radius}
              onChange={(radius) => setChanges({ ...changes, radius })}
            />
          </Labelled>
          <Labelled text={alerts.magnitude}>
            <Choice
              label={alerts.magnitude}
              options={ALERT_MAGNITUDES.map((value) => ({ value, label: t.history.orMore(value) }))}
              value={choice.magnitude}
              onChange={(magnitude) => setChanges({ ...changes, magnitude })}
            />
          </Labelled>
          {(!isOn || hasChanged) && (
            <Button
              kind="main"
              isWaiting={status === "waiting"}
              isOff={!town}
              onPress={() => {
                if (!town) return;
                const { latitude, longitude } = town;
                void run(() => turnOn({ ...choice, latitude, longitude, region: region.id, lang: t.lang }));
              }}
            >
              {isOn ? alerts.save : alerts.turnOn}
            </Button>
          )}
          {isOn && (
            <Button kind="outline" isOff={status === "waiting"} onPress={() => void run(turnOff)}>
              {alerts.turnOff}
            </Button>
          )}
        </View>
      )}
      {/* Some phones are sold without the services of Google, and then it always fails. */}
      {status === "failed" && <Notice title={alerts.failed}>{`${alerts.failedText} ${alerts.cannotAppText}`}</Notice>}
      <Phrases kind="small" colour="soft" style={{ marginTop: 24 }}>
        {alerts.privacy}
      </Phrases>
    </Screen>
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

const styles = StyleSheet.create({
  bell: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: SEA.shallow,
  },
});
