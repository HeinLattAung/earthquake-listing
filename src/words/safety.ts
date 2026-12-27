import type { Lang } from "./langs.ts";

type Advice = { title: string; text: string };
type Part = { title: string; advice: readonly Advice[] };
export type Safety = {
  /** Short names of the parts, to jump to them. */
  jump: { during: string; after: string; before: string };
  title: string;
  /** Drop, cover, hold on. Each has a picture. */
  steps: readonly [Advice, Advice, Advice];
  lead: string;
  exception: Advice;
  parts: { places: Part; after: Part; before: Part };
  sources: { title: string; text: string };
  offline: string;
};

/** What to do in an earthquake. docs/burmese-safety.md names the source of every line. A test compares them. */
const en: Safety = {
  jump: {
    during: "During",
    after: "After",
    before: "Before",
  },
  title: "Drop. Cover. Hold on.",
  steps: [
    {
      title: "Drop",
      text: "Get down on your hands and knees, before the shaking throws you down.",
    },
    {
      title: "Cover",
      text: "Get under a strong table. If there is none, cover your head and neck with your arms.",
    },
    {
      title: "Hold on",
      text: "Hold on to the table until the shaking stops. If it moves, move with it.",
    },
  ],
  lead: "Stay inside until the shaking stops. Do not run. Keep away from windows, outer walls and heavy things that can fall.",
  exception: {
    title: "The one exception: a mud-brick house with a heavy roof",
    text: "If you are on the ground floor and open space is close, go out at once, quickly and carefully. Then get down, away from the building.",
  },
  parts: {
    places: {
      title: "Somewhere else?",
      advice: [
        {
          title: "In bed",
          text: "Stay there. Turn face down and cover your head and neck with a pillow.",
        },
        {
          title: "In a wheelchair",
          text: "Lock the wheels. Bend forward and cover your head and neck.",
        },
        {
          title: "If you cannot get down",
          text: "Stay where you are, hold on to something firm and protect your head.",
        },
        {
          title: "Outside",
          text: "Move away from buildings, trees and power lines. Get down and stay there until the shaking stops.",
        },
        {
          title: "In a car",
          text: "Stop where it is safe, away from bridges, trees and power lines. Stay in the car until the shaking stops.",
        },
        {
          title: "In a tall building",
          text: "Drop, cover and hold on where you are. Never use the lift.",
        },
      ],
    },
    after: {
      title: "When it stops",
      advice: [
        {
          title: "On the coast, go to high ground at once",
          text: "If the shaking was strong, or lasted 20 seconds or more, a tsunami can come within minutes. Go on foot. Do not wait for a warning, and do not go back: waves can keep coming for hours.",
        },
        {
          title: "Expect more shaking",
          text: "Drop, cover and hold on again, every time.",
        },
        {
          title: "Look before you move",
          text: "Check yourself and others for injuries. Put on shoes, because there may be broken glass.",
        },
        {
          title: "Leave a damaged building",
          text: "Check that the stairs are safe, then use them. Never the lift. Do not go back in until someone qualified has checked the building.",
        },
        {
          title: "Watch for fire and gas",
          text: "Put out small fires. If you smell gas, go out at once. Do not light a flame, use a switch or use a phone there.",
        },
        {
          title: "Keep away from fallen power lines",
          text: "Do not touch anything that touches them.",
        },
        {
          title: "Keep away from steep slopes",
          text: "Rocks and earth can slide down, also days later.",
        },
        {
          title: "If you are trapped",
          text: "Send a message, or knock on a pipe or a wall so that people can find you.",
        },
        {
          title: "Send messages, do not call",
          text: "They often get through when calls do not. Save your battery.",
        },
      ],
    },
    before: {
      title: "Before the next one",
      advice: [
        {
          title: "Find the safe places",
          text: "In every room: under a strong table, away from windows and outer walls.",
        },
        {
          title: "Fix what can fall",
          text: "Fasten tall furniture to the wall. Hang nothing heavy over a bed, and keep beds away from windows.",
        },
        {
          title: "Pack a bag for three days",
          text: "Water, food, medicine, a torch, batteries, a radio, cash and your documents.",
        },
        {
          title: "Agree on a meeting place",
          text: "Choose one outside, and decide who tells whom that you are safe.",
        },
        {
          title: "Practise",
          text: "Do it together, twice a year. In a real earthquake there is no time to think.",
        },
      ],
    },
  },
  sources: {
    title: "Where this advice comes from",
    text: "We wrote it in our own words from the advice of the organisations below. It is general advice. If local rescue teams tell you something else, follow them.",
  },
  offline: "This page is saved on your device. It also opens without a connection.",
};

/**
 * Null until a native reader has approved every line of docs/burmese-safety.md. A mistake here could hurt someone.
 * Until then readers of Burmese see the English advice, `SAFETY_IS_MISSING` and a link to UNICEF.
 */
const my: Safety | null = null;

export const safety: Record<Lang, Safety | null> = { en, my, th: null };
export const englishSafety = en;

type Missing = { title: string; text: string; link?: { name: string; url: string } };
/** Above the English advice, for readers of a language that has none. */
export const SAFETY_IS_MISSING: Partial<Record<Lang, Missing>> = {
  my: {
    title: "ဤအကြံပြုချက်များကို မြန်မာဘာသာဖြင့် မရသေးပါ",
    text: "အောက်တွင် ပုံများနှင့် အင်္ဂလိပ်ဘာသာဖြင့်သာ ပြထားပါသည်။",
    link: {
      name: "UNICEF ၏ မြန်မာဘာသာ အကြံပြုချက်များ",
      url: "https://www.unicef.org/myanmar/my/ParentingHub/earthquake-safety-information",
    },
  },
  th: {
    title: "ยังไม่มีคำแนะนำนี้เป็นภาษาไทย",
    text: "ด้านล่างมีภาพประกอบ และข้อความเป็นภาษาอังกฤษเท่านั้น",
  },
};

export const SAFETY_SOURCES = [
  { name: "Red Cross (IFRC)", url: "https://www.ifrc.org/sites/default/files/2021-06/13-EARTHQUAKE-HR.pdf" },
  { name: "UNICEF Myanmar", url: "https://www.unicef.org/myanmar/earthquake-safety-information-en" },
  { name: "Ready.gov", url: "https://www.ready.gov/earthquakes" },
  { name: "Earthquake Country Alliance", url: "https://www.earthquakecountry.org/dropcoverholdon/" },
];
