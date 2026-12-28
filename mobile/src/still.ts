import { AccessibilityInfo } from "react-native";

/** The reader asked the phone for less motion. */
let still = false;
const set = (value: boolean) => {
  still = value;
};
AccessibilityInfo.isReduceMotionEnabled().then(set, () => {});
AccessibilityInfo.addEventListener("reduceMotionChanged", set);

export const isStill = () => still;

/** In milliseconds. Without motion, everything changes at once. */
export const lasting = (duration: number) => (still ? 0 : duration);
