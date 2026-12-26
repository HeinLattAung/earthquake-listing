import { type Catalogue, strongest } from "../core/catalogue.ts";
import type { City } from "../core/cities.ts";
import type { DepthKind } from "../core/depth.ts";
import type { Earthquake } from "../core/earthquake.ts";
import { type Filters, FIRST_YEAR, NEAR_KM } from "../core/filters.ts";
import { distanceKm } from "../core/geo.ts";
import type { Period } from "../core/period.ts";
import { readPlace } from "../core/place.ts";
import { couldReport } from "../core/reports.ts";
import { type Group, isAssumedDepth, NEARBY_KM, type Usual } from "../core/surroundings.ts";
import { momentOf, spanOf, type Unit } from "../core/time.ts";
import type { Words } from "./en.ts";
import { MY_COUNTRIES, MY_TOWNS } from "./my-towns.ts";

/** Changes every digit and keeps the rest: "7.7" becomes "၇.၇". */
const digits = (text: string | number) => String(text).replace(/\d/g, (digit) => "၀၁၂၃၄၅၆၇၈၉"[Number(digit)]!);

const MONTHS = ["ဇန်နဝါရီ", "ဖေဖော်ဝါရီ", "မတ်", "ဧပြီ", "မေ", "ဇွန်", "ဇူလိုင်", "ဩဂုတ်", "စက်တင်ဘာ", "အောက်တိုဘာ", "နိုဝင်ဘာ", "ဒီဇင်ဘာ"];
const SHORT_MONTHS = ["ဇန်", "ဖေ", "မတ်", "ဧ", "မေ", "ဇွန်", "ဇူ", "ဩ", "စက်", "အောက်", "နို", "ဒီ"];

const DIRECTIONS: Record<string, string> = {
  north: "မြောက်",
  northeast: "အရှေ့မြောက်",
  east: "အရှေ့",
  southeast: "အရှေ့တောင်",
  south: "တောင်",
  southwest: "အနောက်တောင်",
  west: "အနောက်",
  northwest: "အနောက်မြောက်",
};
/** "north-northeast" lies between its two parts. */
const direction = (name: string) =>
  name
    .split("-")
    .map((part) => DIRECTIONS[part] ?? part)
    .join("-");

const number = (value: number) => digits(value.toLocaleString("en"));
const magnitude = (value: number) => digits(value.toFixed(1));
/** Round years take another word: ၁၉၅၀\u00a0ပြည့်နှစ်, but ၁၉၅၁\u00a0ခုနှစ်. */
const yearName = (year: number) => `${digits(year)}\u00a0${year % 10 === 0 ? "ပြည့်နှစ်" : "ခုနှစ်"}`;

function town(name: string): string {
  const [place, country] = name.split(", ") as [string, string?];
  const own = MY_TOWNS[place] ?? place;
  return country ? `${own} (${MY_COUNTRIES[country] ?? country})` : own;
}

function placeOf(place: string): string {
  const read = readPlace(place);
  return read.direction === null
    ? `${town(read.town)}အနီး`
    : `${town(read.town)} ${direction(read.direction)}ဘက် ${digits(read.km)}\u00a0ကီလိုမီတာ`;
}

function formatTime(time: number): string {
  const { year, month, day, clock } = momentOf(time);
  return `${yearName(year)} ${MONTHS[month]} ${digits(day)}\u00a0ရက် ${digits(clock)}\u00a0နာရီ`;
}

const UNITS: Record<Unit, string> = { minute: "မိနစ်", hour: "နာရီ", day: "ရက်", month: "လ", year: "နှစ်" };

function formatSpan(seconds: number): string {
  const { count, unit } = spanOf(seconds);
  return count === 0 ? "တစ်မိနစ်အောက်" : `${digits(count)}\u00a0${UNITS[unit]}`;
}
const timeAgo = (time: number, now: number) =>
  spanOf(now - time).count === 0 ? "ယခုလေးတင်" : `လွန်ခဲ့သော ${formatSpan(now - time)}က`;

const depthOf = (depth: number | null) => (depth === null ? "အနက် မသိရပါ" : `အနက်\u00a0${digits(depth)}\u00a0ကီလိုမီတာ`);

const describeQuake = (quake: Earthquake) => `ပြင်းအား\u00a0${magnitude(quake.magnitude)}၊ ${placeOf(quake.place)}`;

const describeDistance = (quake: Earthquake, city: City) =>
  `${town(city.name)}မှ ${number(Math.round(distanceKm(city, quake)))}\u00a0ကီလိုမီတာအကွာ`;

const describePosition = ({ zone, nearBorder }: Earthquake): string | null =>
  zone === "offshore" ? "ပင်လယ်ပြင်" : nearBorder ? "နယ်စပ်အနီး" : null;

const describeNote = (quake: Earthquake, city: City | null | undefined) =>
  [city && describeDistance(quake, city), describePosition(quake)].filter(Boolean).join("၊ ");

function describeReports(quake: Earthquake): string {
  if (quake.felt > 0) return `လှုပ်ခတ်မှု ခံစားရကြောင်း လူ ${number(quake.felt)}\u00a0ဦးက USGS သို့ သတင်းပို့ထားပါသည်။`;
  return couldReport(quake) ? "လှုပ်ခတ်မှု ခံစားရကြောင်း USGS သို့ သတင်းပို့သူ မရှိသေးပါ။" : "";
}

function describeDetails(quake: Earthquake, city: City | null): string {
  const facts = [
    formatTime(quake.time),
    depthOf(quake.depth),
    describePosition(quake),
    city && describeDistance(quake, city),
  ].filter(Boolean);
  return `${facts.join("၊ ")}။ ${describeReports(quake)}`.trim();
}

const DEPTH_WORDS: Record<DepthKind, string> = {
  shallow: "အနက်\u00a0၃၀\u00a0ကီလိုမီတာအောက်",
  middle: "အနက်\u00a0၃၀ မှ ၇၀\u00a0ကီလိုမီတာအထိ",
  deep: "အနက်\u00a0၇၀\u00a0ကီလိုမီတာအထက်",
};

function describeResult(found: number, { from, to, magnitude, depth, near }: Filters, thisYear: number): string {
  const years =
    from === to
      ? `${yearName(from)}အတွင်း`
      : to === thisYear
        ? `${yearName(from)}မှစ၍`
        : `${yearName(from)}မှ ${yearName(to)}အထိ`;
  return [
    years,
    near && `${town(near.name)}မှ ${digits(NEAR_KM)}\u00a0ကီလိုမီတာအတွင်း`,
    depth && DEPTH_WORDS[depth],
    magnitude && `ပြင်းအား\u00a0${digits(magnitude)}\u00a0နှင့်အထက်`,
    found === 0 ? "ငလျင် မတွေ့ပါ" : `ငလျင် ${number(found)}\u00a0ကြိမ်`,
  ]
    .filter(Boolean)
    .join(" ");
}

function describeHowUsual({ others, asStrong, typicalMagnitude }: Usual): string {
  const where = `${yearName(FIRST_YEAR)}မှစ၍ ${digits(NEARBY_KM)}\u00a0ကီလိုမီတာအတွင်း`;
  if (others === 0) return `${where} အခြားငလျင် စာရင်းတွင် မရှိပါ။`;
  const listed = `${where} အခြားငလျင် ${number(others)}\u00a0ကြိမ် စာရင်းတွင် ရှိပါသည်။`;
  if (asStrong === 0) return `${listed} ဤငလျင်သည် အပြင်းဆုံးဖြစ်ပါသည်။`;
  return `${listed} ၎င်းတို့အနက်\u00a0${number(asStrong)}\u00a0ကြိမ်သည် ဤငလျင်နှင့် အနည်းဆုံး ပြင်းအားတူပါသည်။ အများအားဖြင့် ပြင်းအား\u00a0${magnitude(typicalMagnitude!)} ဝန်းကျင် ရှိပါသည်။`;
}

function describeWhatFollowed({ main, before, after }: Group): string {
  const first = before.at(-1);
  const span = first && formatSpan(main.time - first.time);
  const later =
    after.length > 0 &&
    `ဤငလျင်နောက်ပိုင်း အနီးတစ်ဝိုက်တွင် အနည်းဆုံး ${number(after.length)}\u00a0ကြိမ် ထပ်လှုပ်ခဲ့ပြီး အပြင်းဆုံးမှာ ပြင်းအား\u00a0${magnitude(strongest(after, 1)[0]!.magnitude)} ဖြစ်ပါသည်။`;
  const earlier =
    first &&
    (before.length === 1
      ? `ဤငလျင်မတိုင်မီ ${span}အလိုတွင် ပိုအားနည်းသော ငလျင်တစ်ကြိမ် လှုပ်ခဲ့ပါသည်။`
      : `ဤငလျင်မတိုင်မီ ${span}အတွင်း ပိုအားနည်းသော ငလျင် ${number(before.length)}\u00a0ကြိမ် လှုပ်ခဲ့ပါသည်။`);
  return [later, earlier].filter(Boolean).join(" ");
}

function describeDepth(depth: number | null): string {
  if (depth === null) return "ငလျင်၏ အနက်ကို USGS မသိရပါ။";
  const effect =
    depth < 30
      ? "အနက်တိမ်သော ငလျင်များသည် အပေါ်တည့်တည့်ရှိ မြေပြင်ကို အပြင်းဆုံး လှုပ်ခတ်စေပါသည်။"
      : depth <= 70
        ? "ဤအနက်တွင် အပေါ်တည့်တည့်ရှိ လှုပ်ခတ်မှုသည် ပြင်းအားတူ အနက်တိမ်ငလျင်ထက် ပိုအားနည်းပါသည်။"
        : "အနက်ကြီးသော ငလျင်များကို အဝေးမှပင် ခံစားရတတ်သော်လည်း အပေါ်တည့်တည့်တွင် လှုပ်ခတ်မှု ပိုအားနည်းပါသည်။";
  return isAssumedDepth(depth)
    ? `${effect} အနက်ကို မတိုင်းတာနိုင်သည့်အခါ USGS က ${digits(depth)}\u00a0ကီလိုမီတာဟု ရေးလေ့ရှိပါသည်။`
    : effect;
}

const PERIOD_WORDS: Record<Period, string> = {
  "1y": "ပြီးခဲ့သော တစ်နှစ်အတွင်း",
  "10y": "ပြီးခဲ့သော ၁၀\u00a0နှစ်အတွင်း",
  all: "၁၉၀၀\u00a0ပြည့်နှစ်မှစ၍",
};

export const my: Words = {
  lang: "my",
  plain: digits,
  number,
  magnitude,
  shortMonth: (month) => SHORT_MONTHS[month]!,
  formatTime,
  formatDay(time) {
    const { year, month, day } = momentOf(time);
    // The names of the months are long, and lists on a phone have little room.
    return digits([day, month + 1, year].join("-"));
  },
  formatSpan,
  timeAgo,
  after: (n, unit) => `${digits(n)}\u00a0${UNITS[unit]}`,
  town,
  place: placeOf,
  depthOf,
  describeQuake,
  describeDistance,
  describePosition,
  describeNote,
  describeReports,
  describeDetails,
  describeResult,
  describeHowUsual,
  describeWhatFollowed,
  describeDepth,
  describeLink(quake, { main }) {
    const span = formatSpan(Math.abs(quake.time - main.time));
    return {
      before:
        quake.time < main.time
          ? `ဤငလျင်ပြီး ${span}အကြာတွင် ပိုပြင်းသော ငလျင် လှုပ်ခဲ့ပါသည်– `
          : `ပိုပြင်းသော ငလျင်တစ်ခုပြီး ${span}အကြာတွင် လှုပ်ခဲ့ပါသည်– `,
      name: describeQuake(main),
      after: "။ နှစ်ခုစလုံး ဆက်စပ်နေနိုင်ပါသည်။",
    };
  },

  site: {
    name: "မြန်မာ့ငလျင်များ",
    titles: "%s၊ မြန်မာ့ငလျင်များ",
    description: "မြန်မာနိုင်ငံနှင့် အနီးတစ်ဝိုက်ရှိ နောက်ဆုံးငလျင်များနှင့် ၁၉၀၀\u00a0ပြည့်နှစ်မှစ၍ စာရင်းရှိ ငလျင်အားလုံး။",
    language: "မြန်မာ",
    skip: "အကြောင်းအရာသို့ သွားရန်",
    menu: "ပင်မ",
    now: "ယခု",
    history: "မှတ်တမ်း",
    footer:
      "ငလျင်အချက်အလက်များကို အမေရိကန် ဘူမိဗေဒဌာန (USGS) မှ ရယူထားပါသည်။ မြန်မာနိုင်ငံရှိ ပြင်းအား\u00a0၄ အောက် ငလျင်အများစု ဤစာရင်းတွင် မပါပါ။ ဤနေရာတွင် မပေါ်သော လှုပ်ခတ်မှုကိုလည်း ခံစားရနိုင်ပါသည်။ ဤဝဘ်ဆိုက်သည် ကြိုတင်သတိပေးသည့် ဝန်ဆောင်မှု မဟုတ်ပါ။",
  },

  common: {
    magnitude: "ပြင်းအား",
    depth: "အနက်",
    depths: { shallow: "၃၀\u00a0ကီလိုမီတာအောက်", middle: "၃၀ မှ ၇၀\u00a0ကီလိုမီတာ", deep: "၇၀\u00a0ကီလိုမီတာအထက်" },
    yourCity: "သင့်မြို့",
    choose: "ရွေးပါ",
    seeHowFar: "မည်မျှဝေးသည်ကို ကြည့်ရန်",
    open: "ဤငလျင်ကို ဖွင့်ရန်",
    earlier: "ယခင်",
    later: "နောက်",
    tryAgain: "ထပ်ကြိုးစားရန်",
    since1900: "၁၉၀၀ မှစ၍",
    incomplete: "ရှေးစာရင်းများ မပြည့်စုံပါ။ အစက်များခြင်းသည် ငလျင်ပိုများခြင်းကို မဆိုလိုပါ။",
    loading: "ငလျင်များကို ရယူနေသည်…",
    listFailed: "ငလျင်များကို မရယူနိုင်ပါ",
    historyFailed: "၁၉၀၀ မှစ၍ ငလျင်များကို မရယူနိုင်ပါ",
    checkConnection: "အင်တာနက်ချိတ်ဆက်မှုကို စစ်ဆေးပြီး ထပ်ကြိုးစားပါ။",
    notLive: "နောက်ဆုံးရ အချက်အလက် မရနိုင်သေးပါ",
    listSavedOn: (time) => `USGS ကို ဆက်သွယ်၍ မရပါ။ ဤစာရင်းကို ${formatTime(time)}တွင် သိမ်းထားသဖြင့် ထို့နောက်ပိုင်း ငလျင်များ မပါသေးပါ။`,
    earthquakes: "ငလျင်များ",
  },

  now: {
    latest: (time, now) => `နောက်ဆုံးငလျင်သည် ${timeAgo(time, now)} မြန်မာစံတော်ချိန် ${formatTime(time)}တွင် လှုပ်ခဲ့ပါသည်။`,
    strong(quake: Earthquake, since: Catalogue, now: number) {
      return [
        `${timeAgo(quake.time, now)} မြန်မာစံတော်ချိန် ${formatTime(quake.time)}တွင် လှုပ်ခဲ့ပါသည်။`,
        quake.depth !== null && `${depthOf(quake.depth)}။`,
        since.length === 0
          ? "နောက်ထပ် ငလျင်များ လှုပ်နိုင်ပါသည်။"
          : `ထို့နောက် ငလျင် ${number(since.length)}\u00a0ကြိမ် ထပ်လှုပ်ခဲ့ပြီး အပြင်းဆုံးမှာ ပြင်းအား\u00a0${magnitude(strongest(since, 1)[0]!.magnitude)} ဖြစ်ပါသည်။`,
      ]
        .filter(Boolean)
        .join(" ");
    },
    checked: (time, now) => `USGS တွင် ${timeAgo(time, now)} စစ်ဆေးထားပါသည်။ ငလျင်အသစ် ပေါ်လာရန် အချိန်အနည်းငယ် ကြာနိုင်ပါသည်။`,
    count: (n, period) => `${PERIOD_WORDS[period]} ငလျင် ${number(n)}\u00a0ကြိမ်`,
    mostly: "အများစုမှာ ပြင်းအား\u00a0၄\u00a0နှင့်အထက် ဖြစ်ပါသည်။ ပိုသေးသော ငလျင်အနည်းငယ်ကိုသာ USGS က စာရင်းသွင်းပါသည်။",
    periodShown: "ပြထားသော ကာလ",
    periods: { "1y": "၁\u00a0နှစ်", "10y": "၁၀\u00a0နှစ်", all: "၁၉၀၀ မှစ၍" },
    loadingHistory: "၁၉၀၀ မှစ၍ ငလျင်များကို ရယူနေသည်…",
    theLatest: "နောက်ဆုံးငလျင်",
    strongestThisWeek: "ယခုသီတင်းပတ်၏ အပြင်းဆုံးငလျင်",
    under: "မြေမျက်နှာပြင်အောက်",
    underText:
      "နိုင်ငံကို အရှေ့ဘက်မှ ကြည့်ထားပြီး မြောက်ဘက်သည် ညာဘက်တွင် ရှိပါသည်။ အနက်တိမ်သော ငလျင်အများအပြားသည် စစ်ကိုင်းပြတ်ရွေ့တစ်လျှောက် ဖြစ်ပါသည်။ အနက်ကြီးသော ငလျင်များမှာ အိန္ဒိယမြေထုချပ် မြန်မာနိုင်ငံအောက်သို့ ငုပ်ဝင်နေသည့် နေရာတွင် ဖြစ်ပါသည်။",
    underNote:
      "မြင်သာစေရန် အနက်ကို ဆွဲဆန့်ထားပြီး အနက်ပြမျဉ်းများသည် အနောက်ဘက်ရှိ အနက်ကြီးသော ငလျင်များအတွက် မှန်ကန်ပါသည်။ အနက်ကို မတိုင်းတာနိုင်သည့်အခါ USGS က ၁၀ သို့မဟုတ် ၃၅\u00a0ကီလိုမီတာဟု ရေးလေ့ရှိသောကြောင့် အချို့ငလျင်များ အလွှာပြားသဖွယ် ပေါ်နေပါသည်။",
    latestList: "နောက်ဆုံးငလျင်များ",
    strongestList: (period) => `${PERIOD_WORDS[period]} အပြင်းဆုံးငလျင်များ`,
    searchAll: "၁၉၀၀ မှစ၍ ငလျင်အားလုံးကို ရှာရန်",
    none: "ပြစရာ ငလျင် မရှိပါ",
    noneText: "တစ်မိနစ်ခန့်အကြာ ထပ်ကြိုးစားပါ။",
  },

  plots: {
    axis: "မြန်မာမြေပုံနှင့် အချိန်မျဉ်း။ နှစ်ခုစလုံး မြောက်မှတောင်သို့ အမြင့်တူ ပြထားပါသည်။ အောက်ပါစာရင်းများတွင် တူညီသော ငလျင်များ ပါရှိပါသည်။",
    local: "အနီးတစ်ဝိုက်မြေပုံနှင့် အချိန်မျဉ်း။ နှစ်ခုစလုံး မြောက်မှတောင်သို့ အမြင့်တူ ပြထားပါသည်။",
    depth: "ပြားချပ်ချပ် ပြထားသော မြန်မာမြေပုံအောက်တွင် ငလျင်တစ်ခုစီကို ၎င်း၏အနက်၌ ပြထားပါသည်။",
    section: "အနောက်မှအရှေ့သို့ မြေကို ဖြတ်ကြည့်ပုံ။ ငလျင်တစ်ခုစီကို ၎င်း၏အနက်၌ ပြထားပါသည်။",
    mandalay2025: "၂၀၂၅ မန္တလေးငလျင်",
  },

  page: {
    notFound: "ငလျင်ကို မတွေ့ပါ",
    description: (quake) =>
      `မြန်မာစံတော်ချိန် ${formatTime(quake.time)}${quake.depth === null ? "" : `၊ ${depthOf(quake.depth)}`}။ မည်သည့်နေရာတွင် လှုပ်ခဲ့သည်၊ သင့်မြို့မှ မည်မျှဝေးသည်၊ နောက်ပိုင်း ဘာဖြစ်ခဲ့သည်ကို ကြည့်ပါ။`,
    imageAlt: "မြန်မာမြေပုံပေါ်ရှိ ငလျင်၏ တည်နေရာ",
    when: (time, ago) => `${ago} မြန်မာစံတော်ချိန် ${formatTime(time)}။`,
    position: {
      offshore: "ပင်လယ်ပြင်တွင် လှုပ်ခဲ့ပါသည်။",
      border: "နယ်စပ်အနီးတွင် ဖြစ်သဖြင့် တစ်ဖက်နိုင်ငံတွင် လှုပ်ခဲ့ခြင်းလည်း ဖြစ်နိုင်ပါသည်။",
    },
    savedOn: (time) => `USGS ကို ဆက်သွယ်၍ မရပါ။ ဤသည်မှာ ${formatTime(time)}တွင် သိရှိထားသော အချက်အလက် ဖြစ်ပါသည်။`,
    share: "မျှဝေရန်",
    copied: "လင့်ခ်ကို ကူးပြီးပါပြီ",
    copyFailed: "ကူး၍ မရပါ။ ဤစာမျက်နှာ၏ လိပ်စာကို သုံးပါ။",
    tellUsgs: "ခံစားရပါက USGS သို့ သတင်းပို့ရန်",
    moreAtUsgs: "USGS တွင် ဆက်ဖတ်ရန်",
    whoFelt: "ခံစားရသူများ",
    noReports: "ထိုအချိန်က USGS သို့ သတင်းပို့၍ မရသေးပါ။",
    manyDoNot: "ငလျင်ကို ခံစားရသော်လည်း သတင်းမပို့သူ များပါသည်။",
    howUsual: "ဤနေရာတွင် ဖြစ်လေ့ရှိမှု",
    beforeAfter: "ရှေ့နှင့် နောက်",
    alone: "စာရင်းတွင် ဤငလျင်နှင့် ဆက်စပ်ပုံရသော အခြားငလျင် မရှိပါ။",
    followed: (n, isWholeMonth) =>
      isWholeMonth ? `ရက် ၃၀ အတွင်း အနည်းဆုံး ${number(n)}\u00a0ကြိမ် ထပ်လှုပ်ခဲ့သည်` : `ယခုအထိ အနည်းဆုံး ${number(n)}\u00a0ကြိမ် ထပ်လှုပ်ခဲ့သည်`,
    hereSince1900: (n) => `ဤနေရာတွင် ${PERIOD_WORDS.all} ငလျင် ${number(n)}\u00a0ကြိမ်`,
    rule: "နေရာနှင့် အချိန်ဆိုင်ရာ အသုံးများသော စည်းမျဉ်းဖြင့် ရှာထားပါသည်။ အချို့ကို လွတ်သွားနိုင်ပြီး မဆက်စပ်သော ငလျင်လည်း ပါနိုင်ပါသည်။",
    within: `${digits(NEARBY_KM)}\u00a0ကီလိုမီတာအတွင်း။ ရှေးစာရင်းများ မပြည့်စုံသောကြောင့် အစက်များခြင်းသည် ငလျင်ပိုများခြင်းကို မဆိုလိုပါ။`,
    shown: "ပြထားသော ငလျင်များ",
    whatFollowed: "နောက်ဆက်တွဲ",
    thisOne: "ဤငလျင်",
    below: "ဤနေရာ၏ မြေအောက်",
    belowText:
      "ဘယ်ဘက်ရှိ အနောက်မှ ညာဘက်ရှိ အရှေ့သို့ မြေကို ဖြတ်ကြည့်ထားပုံ ဖြစ်ပါသည်။ မြေပုံပေါ်ရှိ ငလျင်များကိုပင် ပြထားပါသည်။ အနက်နှင့် အကွာအဝေးကို စကေးတူ ပြထားသဖြင့် ပုံသဏ္ဌာန်အမှန် ဖြစ်ပါသည်။",
    strongestFollowed: "နောက်ပိုင်း အပြင်းဆုံးငလျင်များ",
    strongestNearby: `၁၉၀၀ မှစ၍ ${digits(NEARBY_KM)}\u00a0ကီလိုမီတာအတွင်း အပြင်းဆုံးငလျင်များ`,
    noOther: "ဤနေရာတွင် အခြားငလျင် စာရင်းမရှိပါ",
    distances: "မြို့များမှ အကွာအဝေး",
    isYourCity: "(သင့်မြို့)",
    km: (km) => `${number(Math.round(km))}\u00a0ကီလိုမီတာ`,
    allNear: (town) => `${town}အနီးရှိ ငလျင်အားလုံး`,
  },

  history: {
    description: "၁၉၀၀\u00a0ပြည့်နှစ်မှစ၍ မြန်မာနိုင်ငံနှင့် အနီးတစ်ဝိုက်ရှိ စာရင်းဝင် ငလျင်အားလုံး။ မြို့၊ ခုနှစ်၊ ပြင်းအားနှင့် အနက်အလိုက် ရှာနိုင်ပါသည်။",
    filter: "ငလျင်များကို စစ်ထုတ်ရန်",
    near: "မြို့အနီး",
    anyTown: "မည်သည့်မြို့မဆို",
    noTown: "ဤအမည်ဖြင့် မြို့မတွေ့ပါ။ အနီးရှိ ပိုကြီးသော မြို့ကို စမ်းကြည့်ပါ။",
    suggestions: "အကြံပြုချက်များ",
    from: "မှ",
    to: "အထိ",
    any: "အားလုံး",
    orMore: (least) => `${digits(least)}\u00a0မှစ၍`,
    clear: "စစ်ထုတ်မှုများ ဖယ်ရှားရန်",
    failedText: "ငလျင်များ ရယူပြီးပါက စစ်ထုတ်မှုများ ပြန်အလုပ်လုပ်ပါမည်။ အင်တာနက်ချိတ်ဆက်မှုကို စစ်ဆေးပါ။",
    nothing: "ဤစစ်ထုတ်မှုများနှင့် ကိုက်ညီသော ငလျင် စာရင်းတွင် မရှိပါ",
    nothingText: "နှစ်ပိုများများ၊ ပြင်းအားပိုနည်းနည်း သို့မဟုတ် အခြားမြို့ဖြင့် စမ်းကြည့်ပါ။",
    newestFirst: "အသစ်ဆုံးမှ စ၍",
    strongestFirst: "အပြင်းဆုံးမှ စ၍",
    order: "အစီအစဉ်",
    newest: "အသစ်ဆုံး",
    strongest: "အပြင်းဆုံး",
    showMore: (n) => `နောက်ထပ် ${digits(n)}\u00a0ခု ပြရန်`,
    shown: (n, all) => `${number(all)}\u00a0ခုအနက်\u00a0${number(n)}\u00a0ခု ပြထားသည်`,
    grew: "တိုးလာသည်မှာ စာရင်းဖြစ်ပြီး ငလျင်မဟုတ်ပါ",
    grewText: [
      "၁၉၇၀ ဝန်းကျင်အထိ ပြင်းထန်သော ငလျင်များကိုသာ မှတ်တမ်းတင်ခဲ့ပါသည်။ ထို့နောက် တိုင်းတာရေးကိရိယာများ ပိုများလာပြီး ပိုသေးသော ငလျင်များပါ စာရင်းဝင်လာပါသည်။",
      "ပြင်းထန်သော ငလျင်များကို ဆယ်စုနှစ်တိုင်းတွင် သတိပြုမိခဲ့ပါသည်။ ၎င်းတို့၏ အရေအတွက်သည် အတက်အကျရှိသော်လည်း ဆက်တိုက် မတိုးလာပါ။",
    ],
    ownScale: "ကော်လံတစ်ခုစီတွင် သီးခြားစကေး ရှိပါသည်။",
    decade: "ဆယ်စုနှစ်",
    decadeOf: (from, isNow) => (isNow ? `${digits(from)}–ယခု` : `${digits(from)}–${digits(from + 9)}`),
    allListed: "စာရင်းအားလုံး",
    strongOnes: "ပြင်းအား\u00a0၆\u00a0နှင့်အထက်",
  },

  missing: {
    pageTitle: "စာမျက်နှာ မတွေ့ပါ",
    page: "ဤစာမျက်နှာ မရှိပါ",
    pageText: "လိပ်စာတွင် အမှားပါနေနိုင်ပါသည်။",
    quake: "ဤငလျင် စာရင်းတွင် မရှိပါ",
    quakeText:
      "သတင်းပို့ချက် မှားယွင်းကြောင်း သိရပါက USGS က ဖယ်ရှားပါသည်။ လိပ်စာ မှားနေခြင်း သို့မဟုတ် ငလျင်သည် မြန်မာနိုင်ငံမှ ဝေးလွန်းခြင်းလည်း ဖြစ်နိုင်ပါသည်။",
    notNow: "ဤငလျင်ကို ယခု မပြနိုင်ပါ",
    notNowText: "USGS ကို ဆက်သွယ်၍ မရပါ။ ဤငလျင်သည် သိမ်းထားသော စာရင်းတွင် မပါပါ။ ငလျင်အသစ်ဖြစ်ပါက မိနစ်အနည်းငယ်အကြာ ထပ်ကြိုးစားပါ။",
    toLatest: "နောက်ဆုံးငလျင်များကို ကြည့်ရန်",
  },
};
