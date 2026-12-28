/**
 * `ground` and `air` are the two surfaces, each with its text (`ink`, `soft`). `dots` are shallow, middle and deep on
 * the ground, `marks` the same three on air. Red stays free for a strong earthquake.
 */
const THEMES = {
  cobalt: { name: "Cobalt", ground: "#1b34b8", land: "#3f58d6", ink: "#ffffff", soft: "#ccd5ff", chosen: "#3049cc", dots: ["#ffd84a", "#ffa3c7", "#7df0d2"], air: "#ffffff", airInk: "#11194a", airSoft: "#4d5682", airChosen: "#e3e8ff", marks: ["#946200", "#b82a6b", "#0b7a62"], room: "#dde3fb" },
  violet: { name: "Violet", ground: "#3a1a66", land: "#5d3a91", ink: "#fbf7ff", soft: "#d5c2f0", chosen: "#54308a", dots: ["#ff9ed2", "#ffd166", "#7fe3f5"], air: "#f1e8ff", airInk: "#28104a", airSoft: "#604a80", airChosen: "#dccaf7", marks: ["#b3247d", "#8a5a00", "#0c6c80"], room: "#e2d6f3" },
  forest: { name: "Forest", ground: "#0f4a35", land: "#2b6c52", ink: "#f7ffe8", soft: "#bfe0c4", chosen: "#236248", dots: ["#d8f24e", "#ffb37a", "#8fdcff"], air: "#e6f5b8", airInk: "#0c2e22", airSoft: "#41604a", airChosen: "#cfe58f", marks: ["#4f6a00", "#a04a10", "#0f6690"], room: "#d5e4c4" },
  daylight: { name: "Daylight", ground: "#cfe0ff", land: "#a9c4f5", ink: "#13213f", soft: "#42537a", chosen: "#b3cbfa", dots: ["#c2255c", "#9a5600", "#0b6e8a"], air: "#ffffff", airInk: "#13213f", airSoft: "#52607f", airChosen: "#e4edff", marks: ["#c2255c", "#9a5600", "#0b6e8a"], room: "#eef2fa" },
  teal: { name: "Teal, as now", ground: "#123c46", land: "#285a64", ink: "#f1f6f3", soft: "#b5cbca", chosen: "#225561", dots: ["#ff9276", "#f3c65a", "#79dcd3"], air: "#ffffff", airInk: "#17262e", airSoft: "#53636b", airChosen: "#dde7df", marks: ["#b3263a", "#a86a00", "#1f6f78"], room: "#dde7df" },
};
const ALARM = { air: "#b8152f", airInk: "#ffffff", airSoft: "#ffffff", airChosen: "#8f0f24", marks: ["#ffffff", "#ffffff", "#ffffff"] };
