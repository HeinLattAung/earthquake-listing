import { AccessibilityInfo } from "react-native";

/** The reader asked the phone for less motion. */
let isStill = false;
const set = (value: boolean) => {
  isStill = value;
};
AccessibilityInfo.isReduceMotionEnabled().then(set, () => {});
AccessibilityInfo.addEventListener("reduceMotionChanged", set);

/** In milliseconds. Without motion, everything changes at once. */
export const lasting = (duration: number) => (isStill ? 0 : duration);
