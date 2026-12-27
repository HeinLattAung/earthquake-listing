import { useState } from "react";
import type { Point } from "../../core/earthquake.ts";

type Here =
  | { status: "unused" | "waiting" | "failed" }
  /** `rough` is how far off it can be, in kilometres. */
  | { status: "found"; point: Point; rough: number };

/** Asks only when the visitor presses the button. The location stays in the memory of this page. */
export function useHere() {
  const [here, setHere] = useState<Here>({ status: "unused" });

  function locate() {
    if (!("geolocation" in navigator)) return setHere({ status: "failed" });
    setHere({ status: "waiting" });
    navigator.geolocation.getCurrentPosition(
      // A town is close enough, and the exact position would take longer and use more battery.
      ({ coords: { latitude, longitude, accuracy } }) =>
        setHere({ status: "found", point: { latitude, longitude }, rough: accuracy / 1000 }),
      () => setHere({ status: "failed" }),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 300_000 },
    );
  }
  return { here, locate, forget: () => setHere({ status: "unused" }) };
}
