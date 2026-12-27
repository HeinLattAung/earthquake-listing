import { type Catalogue, strongest } from "../core/catalogue.ts";
import type { City } from "../core/cities.ts";
import type { DepthKind } from "../core/depth.ts";
import type { Earthquake, Point } from "../core/earthquake.ts";
import { type Filters, FIRST_YEAR, NEAR_KM } from "../core/filters.ts";
import { distanceKm } from "../core/geo.ts";
import type { Period } from "../core/period.ts";
import { readPlace } from "../core/place.ts";
import { couldReport } from "../core/reports.ts";
import { type Group, isAssumedDepth, NEARBY_KM, type Usual } from "../core/surroundings.ts";
import type { Region } from "../core/region.ts";
import { momentOf, spanOf, type Unit } from "../core/time.ts";
import type { Words } from "./en.ts";
import { MY_COUNTRIES, MY_TOWNS } from "./my-towns.ts";
import { MY_REGIONS } from "./my-regions.ts";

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

const UNITS: Record<Unit, string> = { minute: "မိနစ်", hour: "နာရီ", day: "ရက်", month: "လ", year: "နှစ်" };

function formatSpan(seconds: number): string {
  const { count, unit } = spanOf(seconds);
  return count === 0 ? "တစ်မိနစ်အောက်" : `${digits(count)}\u00a0${UNITS[unit]}`;
}
const timeAgo = (time: number, now: number) =>
  spanOf(now - time).count === 0 ? "ယခုလေးတင်" : `လွန်ခဲ့သော ${formatSpan(now - time)}က`;

const depthOf = (depth: number | null) => (depth === null ? "အနက် မသိရပါ" : `အနက်\u00a0${digits(depth)}\u00a0ကီလိုမီတာ`);

const describeQuake = (quake: Earthquake) => `ပြင်းအား\u00a0${magnitude(quake.magnitude)}၊ ${placeOf(quake.place)}`;

const describeDistance = (quake: Point, city: City) =>
  `${town(city.name)}မှ ${number(Math.round(distanceKm(city, quake)))}\u00a0ကီလိုမီတာအကွာ`;

const describePosition = ({ zone, nearBorder }: Earthquake): string | null =>
  zone === "offshore" ? "ပင်လယ်ပြင်" : nearBorder ? "နယ်စပ်အနီး" : zone === "abroad" ? "နယ်စပ်တစ်ဖက်" : null;

const describeNote = (quake: Earthquake, city: City | null | undefined) =>
  [city && describeDistance(quake, city), describePosition(quake)].filter(Boolean).join("၊ ");

function describeReports(quake: Earthquake): string {
  if (quake.felt > 0) return `လှုပ်ခတ်မှု ခံစားရကြောင်း လူ ${number(quake.felt)}\u00a0ဦးက USGS သို့ သတင်းပို့ထားပါသည်။`;
  return couldReport(quake) ? "လှုပ်ခတ်မှု ခံစားရကြောင်း USGS သို့ သတင်းပို့သူ မရှိသေးပါ။" : "";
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

function describeDepth({ depth, source }: Earthquake): string {
  if (depth === null) return "ငလျင်၏ အနက်ကို USGS မသိရပါ။";
  const effect =
    depth < 30
      ? "အနက်တိမ်သော ငလျင်များသည် အပေါ်တည့်တည့်ရှိ မြေပြင်ကို အပြင်းဆုံး လှုပ်ခတ်စေပါသည်။"
      : depth <= 70
        ? "ဤအနက်တွင် အပေါ်တည့်တည့်ရှိ လှုပ်ခတ်မှုသည် ပြင်းအားတူ အနက်တိမ်ငလျင်ထက် ပိုအားနည်းပါသည်။"
        : "အနက်ကြီးသော ငလျင်များကို အဝေးမှပင် ခံစားရတတ်သော်လည်း အပေါ်တည့်တည့်တွင် လှုပ်ခတ်မှု ပိုအားနည်းပါသည်။";
  return isAssumedDepth(depth) && !source
    ? `${effect} အနက်ကို မတိုင်းတာနိုင်သည့်အခါ USGS က ${digits(depth)}\u00a0ကီလိုမီတာဟု ရေးလေ့ရှိပါသည်။`
    : effect;
}

const PERIOD_WORDS: Record<Period, string> = {
  "1y": "ပြီးခဲ့သော တစ်နှစ်အတွင်း",
  "10y": "ပြီးခဲ့သော ၁၀\u00a0နှစ်အတွင်း",
  all: "၁၉၀၀\u00a0ပြည့်နှစ်မှစ၍",
};

export function my({ id, timeZone }: Region): Words {
  const words = MY_REGIONS[id];
  if (!words) throw new Error(`Nobody has written ${id} in Burmese`);
  const { name } = words;

  function formatTime(time: number): string {
    const { year, month, day, clock } = momentOf(time, timeZone);
    return `${yearName(year)} ${MONTHS[month]} ${digits(day)}\u00a0ရက် ${digits(clock)}\u00a0နာရီ`;
  }

  /** The names of the months are long, and lists on a phone have little room. */
  function formatDay(time: number): string {
    const { year, month, day } = momentOf(time, timeZone);
    return digits([day, month + 1, year].join("-"));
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

  return {
    lang: "my",
    region: id,
    country: `${name}နိုင်ငံ`,
    plain: digits,
    year: digits,
    yearsAhead: 0,
    comma: "၊ ",
    number,
    magnitude,
    shortMonth: (month) => SHORT_MONTHS[month]!,
    formatTime,
    formatDay,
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
      name: words.site,
      titles: `%s၊ ${words.site}`,
      description: `${name}နိုင်ငံနှင့် အနီးတစ်ဝိုက်ရှိ နောက်ဆုံးငလျင်များနှင့် ၁၉၀၀\u00a0ပြည့်နှစ်မှစ၍ စာရင်းရှိ ငလျင်အားလုံး။`,
      skip: "အကြောင်းအရာသို့ သွားရန်",
      menu: "ပင်မ",
      now: "ယခု",
      near: "အနီးအနား",
      history: "မှတ်တမ်း",
      safety: "ဘာလုပ်ရမလဲ",
      safetyNow: "ယခု ဘာလုပ်ရမလဲ",
      footer: words.footer,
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
      gap: "အားနည်းသော ငလျင်အချို့ မပါပါ",
      gapSince: (time) => `ထိုင်းဌာနသည် ${formatTime(time)}မှစ၍ မဖြေပါ။ USGS ၏ စာရင်းမှာ ရှိပါသည်။`,
      earthquakes: "ငလျင်များ",
    },

    now: {
      latest: (time, now) => `နောက်ဆုံးငလျင်သည် ${timeAgo(time, now)} ${name}စံတော်ချိန် ${formatTime(time)}တွင် လှုပ်ခဲ့ပါသည်။`,
      strong(quake: Earthquake, since: Catalogue, now: number) {
        return [
          `${timeAgo(quake.time, now)} ${name}စံတော်ချိန် ${formatTime(quake.time)}တွင် လှုပ်ခဲ့ပါသည်။`,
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
      mostly: words.mostly,
      periodShown: "ပြထားသော ကာလ",
      periods: { "1y": "၁\u00a0နှစ်", "10y": "၁၀\u00a0နှစ်", all: "၁၉၀၀ မှစ၍" },
      loadingHistory: "၁၉၀၀ မှစ၍ ငလျင်များကို ရယူနေသည်…",
      theLatest: "နောက်ဆုံးငလျင်",
      strongestThisWeek: "ယခုသီတင်းပတ်၏ အပြင်းဆုံးငလျင်",
      under: "မြေမျက်နှာပြင်အောက်",
      underText: words.underText,
      underNote:
        "မြင်သာစေရန် အနက်ကို ဆွဲဆန့်ထားပြီး အနက်ပြမျဉ်းများသည် အနောက်ဘက်ရှိ အနက်ကြီးသော ငလျင်များအတွက် မှန်ကန်ပါသည်။ အနက်ကို မတိုင်းတာနိုင်သည့်အခါ USGS က ၁၀ သို့မဟုတ် ၃၅\u00a0ကီလိုမီတာဟု ရေးလေ့ရှိသောကြောင့် အချို့ငလျင်များ အလွှာပြားသဖွယ် ပေါ်နေပါသည်။",
      latestList: "နောက်ဆုံးငလျင်များ",
      strongestList: (period) => `${PERIOD_WORDS[period]} အပြင်းဆုံးငလျင်များ`,
      searchAll: "၁၉၀၀ မှစ၍ ငလျင်အားလုံးကို ရှာရန်",
      nothingListed: "၁၉၀၀ ပြည့်နှစ်မှစ၍ USGS ၏ စာရင်းတွင် ငလျင် မရှိပါ",
      nothingListedText: "သို့သော် ငလျင်ကို ခံစားခဲ့ရနိုင်ပါသည်။ နိုင်ငံအများစုတွင် အားနည်းသော ငလျင်များ မပါပါ။",
    },

    plots: {
      axis: `${name}မြေပုံနှင့် အချိန်မျဉ်း။ နှစ်ခုစလုံး မြောက်မှတောင်သို့ အမြင့်တူ ပြထားပါသည်။ အောက်ပါစာရင်းများတွင် တူညီသော ငလျင်များ ပါရှိပါသည်။`,
      across: "မြေပုံနှင့် အချိန်မျဉ်း။ နှစ်ခုစလုံးသည် အနောက်မှ အရှေ့သို့ တူညီပြီး အသစ်ဆုံးမှာ အပေါ်ဆုံးတွင် ရှိပါသည်။",
      local: "အနီးတစ်ဝိုက်မြေပုံနှင့် အချိန်မျဉ်း။ နှစ်ခုစလုံး မြောက်မှတောင်သို့ အမြင့်တူ ပြထားပါသည်။",
      depth: `ပြားချပ်ချပ် ပြထားသော ${name}မြေပုံအောက်တွင် ငလျင်တစ်ခုစီကို ၎င်း၏အနက်၌ ပြထားပါသည်။`,
      section: "အနောက်မှအရှေ့သို့ မြေကို ဖြတ်ကြည့်ပုံ။ ငလျင်တစ်ခုစီကို ၎င်း၏အနက်၌ ပြထားပါသည်။",
      named: words.named,
    },

    page: {
      notFound: "ငလျင်ကို မတွေ့ပါ",
      description: (quake) =>
        `${name}စံတော်ချိန် ${formatTime(quake.time)}${quake.depth === null ? "" : `၊ ${depthOf(quake.depth)}`}။ မည်သည့်နေရာတွင် လှုပ်ခဲ့သည်၊ သင့်မြို့မှ မည်မျှဝေးသည်၊ နောက်ပိုင်း ဘာဖြစ်ခဲ့သည်ကို ကြည့်ပါ။`,
      imageAlt: `${name}မြေပုံပေါ်ရှိ ငလျင်၏ တည်နေရာ`,
      when: (time, ago) => `${ago} ${name}စံတော်ချိန် ${formatTime(time)}။`,
      position: {
        offshore: "ပင်လယ်ပြင်တွင် လှုပ်ခဲ့ပါသည်။",
        border: "နယ်စပ်အနီးတွင် ဖြစ်သဖြင့် တစ်ဖက်နိုင်ငံတွင် လှုပ်ခဲ့ခြင်းလည်း ဖြစ်နိုင်ပါသည်။",
        abroad: "နယ်စပ်တစ်ဖက်ရှိ အိမ်နီးချင်းနိုင်ငံတွင် လှုပ်ခဲ့ပါသည်။",
      },
      savedOn: (time) => `USGS ကို ဆက်သွယ်၍ မရပါ။ ဤသည်မှာ ${formatTime(time)}တွင် သိရှိထားသော အချက်အလက် ဖြစ်ပါသည်။`,
      share: "မျှဝေရန်",
      copied: "လင့်ခ်ကို ကူးပြီးပါပြီ",
      copyFailed: "ကူး၍ မရပါ။ ဤစာမျက်နှာ၏ လိပ်စာကို သုံးပါ။",
      tellUsgs: "ခံစားရပါက USGS သို့ သတင်းပို့ရန်",
      moreAtUsgs: "USGS တွင် ဆက်ဖတ်ရန်",
      moreAtService: "ထိုင်းဌာန၏ နောက်ဆုံးငလျင်များ (ထိုင်းဘာသာ)",
      whoFelt: "ခံစားရသူများ",
      noReports: "ထိုအချိန်က USGS သို့ သတင်းပို့၍ မရသေးပါ။",
      onlyService: "ထိုင်းဌာန၏ စာရင်းတွင်သာ ပါသောကြောင့် USGS သို့ သတင်းပို့၍ မရပါ။",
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

    near: {
      title: "အနီးအနားရှိ ငလျင်များ",
      description: `${name}နိုင်ငံရှိ မြို့ကို ရွေးပါ သို့မဟုတ် သင့်တည်နေရာကို သုံးပါ။ အနီးတစ်ဝိုက်ရှိ ငလျင်များကို ကြည့်နိုင်ပါသည်။`,
      ask: "ငလျင်က မည်မျှနီးသလဲ",
      askText: "မြို့ကို ရွေးပါ သို့မဟုတ် သင့်တည်နေရာကို သုံးပါ။ အနီးတစ်ဝိုက်ရှိ ငလျင်များကို ပြပါမည်။",
      town: "မြို့",
      typeTown: words.typeTown,
      locate: "ကျွန်ုပ်၏ တည်နေရာကို သုံးရန်",
      privacy: "သင့်တည်နေရာကို ဤစက်ထဲတွင်သာ သုံးပါသည်။ မည်သည့်နေရာသို့မျှ မပို့ပါ။ မသိမ်းပါ။",
      you: "သင့်နေရာ",
      yourPlace: "သင့်နေရာ",
      latest: (place, distance) => `${place}အနီး နောက်ဆုံးငလျင်သည် ${distance}အကွာတွင် လှုပ်ခဲ့ပါသည်`,
      what: (quake, now) =>
        `${describeQuake(quake)}။ ${timeAgo(quake.time, now)} ${name}စံတော်ချိန် ${formatTime(quake.time)}။`,
      nearest: (quake, distance, period) =>
        `${PERIOD_WORDS[period]} အနီးဆုံးငလျင်မှာ ${distance}အကွာတွင် ဖြစ်ပါသည်။ ပြင်းအား\u00a0${magnitude(quake.magnitude)}၊ ${formatDay(quake.time)}။`,
      alsoNearest: (period) => `ဤငလျင်သည် ${PERIOD_WORDS[period]} အနီးဆုံးငလျင်လည်း ဖြစ်ပါသည်။`,
      onlyOne: (period) => `${PERIOD_WORDS[period]} စာရင်းတွင် ဤငလျင်တစ်ကြိမ်သာ ရှိပါသည်။`,
      none: (place, radius, period) =>
        `${PERIOD_WORDS[period]} ${place}မှ ${digits(radius)}\u00a0ကီလိုမီတာအတွင်း ငလျင် စာရင်းတွင် မရှိပါ`,
      noneText: words.nothingNear,
      wider: (radius) => `${digits(radius)}\u00a0ကီလိုမီတာအတွင်း ရှာရန်`,
      radius: "အကွာအဝေး (ကီလိုမီတာ)",
      period: "ကာလ",
      count: (n, radius, period) =>
        `${PERIOD_WORDS[period]} ${digits(radius)}\u00a0ကီလိုမီတာအတွင်း ငလျင် ${number(n)}\u00a0ကြိမ်`,
      orders: { newest: "အသစ်ဆုံး", nearest: "အနီးဆုံး", strongest: "အပြင်းဆုံး" },
      km: "ကီလိုမီတာ",
      away: "အကွာ",
      far: `သင်သည် ${name}နိုင်ငံမှ ဝေးနေပုံရပါသည်`,
      farText: `ဤဝဘ်ဆိုက်သည် ${name}နိုင်ငံနှင့် အနီးတစ်ဝိုက်ရှိ ငလျင်များကိုသာ ပြပါသည်။ မြို့တစ်မြို့ကို ရွေးနိုင်ပါသည်။`,
      failed: "သင့်တည်နေရာကို မရရှိပါ",
      failedText: "ဘရောက်ဇာက တည်နေရာကို မပေးပါ။ အနီးဆုံးမြို့ကို ရွေးပါ။",
      rough: (km) => `သင့်တည်နေရာကို ${number(km)}\u00a0ကီလိုမီတာခန့် အမှားဖြင့်သာ သိရပါသည်`,
      roughText: "အကွာအဝေးများလည်း ထိုမျှ မှားနိုင်ပါသည်။ ပိုမှန်ကန်စေရန် သင့်မြို့ကို ရွေးပါ။",
      map: "စက်ဝိုင်းပါသော အနီးတစ်ဝိုက်မြေပုံနှင့် အချိန်မျဉ်း။ နှစ်ခုစလုံး မြောက်မှတောင်သို့ အမြင့်တူ ပြထားပါသည်။ အောက်ပါစာရင်းတွင် တူညီသော ငလျင်များ ပါရှိပါသည်။",
    },

    alerts: {
      page: "အသိပေးချက်များ",
      description: "သင့်မြို့အနီး ငလျင်လှုပ်ပြီးနောက် သင့်ဖုန်း သို့မဟုတ် ကွန်ပျူတာသို့ အသိပေးချက် ပို့ပါသည်။",
      title: (quake, city) => `ပြင်းအား\u00a0${magnitude(quake.magnitude)}၊ ${describeDistance(quake, city)}`,
      body: (quake) => `${placeOf(quake.place)}။ ${name}စံတော်ချိန် ${formatTime(quake.time)}။`,
      heading: "သင့်အနီးရှိ ငလျင်များကို သိရှိရန်",
      text: "မြို့ကို ရွေးပါ။ ထိုမြို့အနီးရှိ ငလျင်ကို USGS က စာရင်းသွင်းသည့်အခါ အသိပေးချက် ရောက်လာပါမည်။ ဖုန်းပိတ်ထားသည့် မျက်နှာပြင်ပေါ်တွင်လည်း ပေါ်ပါမည်။",
      notAWarning:
        "ငလျင်မလှုပ်မီ မဟုတ်ဘဲ လှုပ်ပြီးမှ ရောက်ပါသည်။ USGS က စာရင်းသွင်းရန် မိနစ်အနည်းငယ် ကြာပါသည်။ တစ်ခါတစ်ရံ နာရီပေါင်းများစွာ ကြာနိုင်ပါသည်။",
      town: "မြို့",
      radius: "အကွာအဝေး (ကီလိုမီတာ)",
      radii: (radius) => (radius === 0 ? "တစ်နိုင်ငံလုံး" : digits(radius)),
      magnitude: "ပြင်းအား",
      link: "အသိပေးချက်များ ရယူရန်",
      turnOn: "အသိပေးချက်များ ဖွင့်ရန်",
      save: "ပြောင်းလဲမှုများ သိမ်းရန်",
      turnOff: "ပိတ်ရန်",
      on: "အသိပေးချက်များ ဖွင့်ထားပါသည်",
      elsewhere: (city) => `${town(city.name)} အတွက် ဖြစ်ပါသည်။ ဤနေရာတွင် မြို့တစ်မြို့ကို ရွေးပါက ထိုမြို့အတွက် ပြောင်းသွားပါမည်။`,
      choice: (radius, least, city) =>
        radius === 0
          ? `${name}နိုင်ငံနှင့် အနီးတစ်ဝိုက်ရှိ ပြင်းအား\u00a0${digits(least)}\u00a0နှင့်အထက် ငလျင်များ။`
          : `${town(city.name)}မှ ${digits(radius)}\u00a0ကီလိုမီတာအတွင်း ပြင်းအား\u00a0${digits(least)}\u00a0နှင့်အထက် ငလျင်များ။`,
      privacy:
        "Google၊ Apple၊ Mozilla သို့မဟုတ် Microsoft က ဤစက်အတွက် ပြုလုပ်ပေးသော လိပ်စာနှင့် ဤနေရာတွင် သင်ရွေးထားသည်များကိုသာ ကျွန်ုပ်တို့၏ ဆာဗာတွင် သိမ်းပါသည်။ အမည်နှင့် တည်နေရာကို မသိမ်းပါ။ ပိတ်လိုက်ပါက ဖျက်ပါသည်။",
      refused: "အသိပေးချက်များကို ပိတ်ထားပါသည်",
      refusedText: "ဘရောက်ဇာ သို့မဟုတ် ဖုန်း၏ ဆက်တင်တွင် ခွင့်ပြုပြီး ထပ်စမ်းကြည့်ပါ။",
      settings: "ဆက်တင်များ ဖွင့်ရန်",
      failed: "အသိပေးချက်များကို ပြောင်း၍မရပါ",
      failedText: "အင်တာနက်ချိတ်ဆက်မှုကို စစ်ဆေးပြီး ထပ်စမ်းကြည့်ပါ။ ယခင်ရွေးထားသည်များ ဆက်လက် အသုံးဝင်ပါသည်။",
      late: "အသိပေးချက်များ နောက်ကျနေပါသည်",
      lateText: "ကျွန်ုပ်တို့၏ ဆာဗာက USGS ကို အတန်ကြာ မဆက်သွယ်နိုင်သေးပါ။ နောက်ဆုံးငလျင်များကို စာရင်းတွင် ကြည့်ပါ။",
      cannot: "ဤဘရောက်ဇာသည် အသိပေးချက်များကို မပြနိုင်ပါ",
      cannotText: "Chrome၊ Edge၊ Firefox သို့မဟုတ် Safari ကို သုံးပါ။ Private window ကို မသုံးပါနှင့်။",
      cannotApp: "ဤဖုန်းတွင် အသိပေးချက်များ မရနိုင်ပါ",
      cannotAppText: "Google Play services လိုအပ်ပါသည်။",
      iphone: "ဤဝဘ်ဆိုက်ကို ပင်မမျက်နှာပြင်သို့ အရင်ထည့်ပါ",
      iphoneSteps: [
        "Safari ရှိ Share ခလုတ်ကို နှိပ်ပါ။",
        "“Add to Home Screen” ကို ရွေးပါ။",
        "အိုင်ကွန်အသစ်မှ ဝဘ်ဆိုက်ကို ဖွင့်ပြီး ဤစာမျက်နှာသို့ ပြန်လာပါ။",
      ],
      iphoneText: "iPhone တွင် ဤနည်းဖြင့်သာ အသိပေးချက်များ ရနိုင်ပါသည်။ iOS 16.4 နှင့်အထက် လိုအပ်ပါသည်။",
    },

    history: {
      description: `၁၉၀၀\u00a0ပြည့်နှစ်မှစ၍ ${name}နိုင်ငံနှင့် အနီးတစ်ဝိုက်ရှိ စာရင်းဝင် ငလျင်အားလုံး။ မြို့၊ ခုနှစ်၊ ပြင်းအားနှင့် အနက်အလိုက် ရှာနိုင်ပါသည်။`,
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
      grewText: words.grew,
      ownScale: "ကော်လံတစ်ခုစီတွင် သီးခြားစကေး ရှိပါသည်။",
      decade: "ဆယ်စုနှစ်",
      decadeOf: (from, isNow) => (isNow ? `${digits(from)}–ယခု` : `${digits(from)}–${digits(from + 9)}`),
      allListed: "စာရင်းအားလုံး",
      strongOnes: "ပြင်းအား\u00a0၆\u00a0နှင့်အထက်",
    },

    countries: {
      title: "နိုင်ငံအားလုံး",
      description: "ကမ္ဘာ့နိုင်ငံအားလုံးရှိ ငလျင်များ၊ USGS မှ။",
      text: (n) => `နိုင်ငံနှင့် နယ်မြေ ${number(n)} ခု၊ ၁၉၀၀ ပြည့်နှစ်မှစ၍။ ဤနေရာတွင် ရွေးချယ်သော နိုင်ငံကို ဤဝဘ်ဆိုက်တွင် ဦးစွာ ပြပါမည်။`,
      search: "နိုင်ငံ",
      example: "ဥပမာ Japan",
      none: "ဤအမည်ဖြင့် နိုင်ငံ မရှိပါ",
      noneText: "အင်္ဂလိပ်အမည်ဖြင့် ရှာကြည့်ပါ။",
      found: (n) => `နိုင်ငံ ${number(n)} ခု တွေ့ပါသည်`,
      strongest: "၁၉၀၀ မှစ၍ အပြင်းဆုံး ငလျင်၏ ပြင်းအားနှင့် ခုနှစ်",
      strongestOf: (value, year) => `${magnitude(value)}၊ ${digits(String(year))}`,
      nothing: "မရှိပါ",
      current: "သင် ဤနေရာတွင် ရှိသည်",
      borders: "နယ်နိမိတ်များကို ငလျင်များ ခွဲခြားရန်သာ သုံးပါသည်။",
    },

    missing: {
      pageTitle: "စာမျက်နှာ မတွေ့ပါ",
      page: "ဤစာမျက်နှာ မရှိပါ",
      pageText: "လိပ်စာတွင် အမှားပါနေနိုင်ပါသည်။",
      quake: "ဤငလျင် စာရင်းတွင် မရှိပါ",
      quakeText: `သတင်းပို့ချက် မှားယွင်းကြောင်း သိရပါက USGS က ဖယ်ရှားပါသည်။ လိပ်စာ မှားနေခြင်း သို့မဟုတ် ငလျင်သည် ${name}နိုင်ငံမှ ဝေးလွန်းခြင်းလည်း ဖြစ်နိုင်ပါသည်။`,
      notNow: "ဤငလျင်ကို ယခု မပြနိုင်ပါ",
      notNowText: "USGS ကို ဆက်သွယ်၍ မရပါ။ ဤငလျင်သည် သိမ်းထားသော စာရင်းတွင် မပါပါ။ ငလျင်အသစ်ဖြစ်ပါက မိနစ်အနည်းငယ်အကြာ ထပ်ကြိုးစားပါ။",
      toLatest: "နောက်ဆုံးငလျင်များကို ကြည့်ရန်",
    },
  };
}
