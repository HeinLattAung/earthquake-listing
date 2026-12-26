import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { type Period, PERIODS } from "../../core/period.ts";

type Address = { period: Period | null; quake: string | null };

/** The address keeps a copy of the period and the selection, so going back from an earthquake finds the same view. */
export function useAddress(): Address & { set: (changes: Partial<Address>) => void } {
  const params = useSearchParams();
  const [address, setAddress] = useState((): Address => {
    const period = params.get("period");
    return { period: PERIODS.find((value) => value === period) ?? null, quake: params.get("quake") };
  });

  return {
    ...address,
    set(changes) {
      setAddress((old) => ({ ...old, ...changes }));
      const next = new URLSearchParams(location.search);
      for (const [name, value] of Object.entries(changes)) if (value) next.set(name, value);
      history.replaceState(null, "", `?${next}`);
    },
  };
}
