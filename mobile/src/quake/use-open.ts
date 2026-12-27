import { useRouter } from "expo-router";
import type { Earthquake } from "../../../src/core/earthquake.ts";

/** To the page of an earthquake. */
export function useOpen() {
  const router = useRouter();
  return ({ id }: Earthquake) => router.push({ pathname: "/earthquake/[id]", params: { id } });
}
