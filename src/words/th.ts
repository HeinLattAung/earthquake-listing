import { type Catalogue, strongest } from "../core/catalogue.ts";
import type { City } from "../core/cities.ts";
import type { DepthKind } from "../core/depth.ts";
import type { Earthquake, Point } from "../core/earthquake.ts";
import { type Filters, FIRST_YEAR, NEAR_KM } from "../core/filters.ts";
import { distanceKm } from "../core/geo.ts";
import type { Period } from "../core/period.ts";
import { readPlace } from "../core/place.ts";
import type { Region } from "../core/region.ts";
import { couldReport } from "../core/reports.ts";
import { type Group, isAssumedDepth, NEARBY_KM, type Usual } from "../core/surroundings.ts";
import { momentOf, spanOf, type Unit } from "../core/time.ts";
import type { Words } from "./en.ts";
import { TH_ABROAD, TH_COUNTRIES } from "./th-abroad.ts";
import towns from "./th-towns.json" with { type: "json" };

/** The Thai calendar begins 543 years earlier: 2025 is 2568. */
const YEARS_AHEAD = 543;
const yearName = (year: number) => String(year + YEARS_AHEAD);
const SINCE = `ตั้งแต่ปี\u00a0${yearName(FIRST_YEAR)}`;

const MONTHS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];
const SHORT_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

/** Thai names eight. The ones between them lean to one side: "north, a little to the east". */
const DIRECTIONS: Record<string, string> = {
  north: "เหนือ",
  "north-northeast": "เหนือค่อนไปทางตะวันออก",
  northeast: "ตะวันออกเฉียงเหนือ",
  "east-northeast": "ตะวันออกค่อนไปทางเหนือ",
  east: "ตะวันออก",
  "east-southeast": "ตะวันออกค่อนไปทางใต้",
  southeast: "ตะวันออกเฉียงใต้",
  "south-southeast": "ใต้ค่อนไปทางตะวันออก",
  south: "ใต้",
  "south-southwest": "ใต้ค่อนไปทางตะวันตก",
  southwest: "ตะวันตกเฉียงใต้",
  "west-southwest": "ตะวันตกค่อนไปทางใต้",
  west: "ตะวันตก",
  "west-northwest": "ตะวันตกค่อนไปทางเหนือ",
  northwest: "ตะวันตกเฉียงเหนือ",
  "north-northwest": "เหนือค่อนไปทางตะวันตก",
};

const number = (value: number) => value.toLocaleString("en");
const magnitude = (value: number) => value.toFixed(1);
const kilometres = (km: number) => `${number(km)}\u00a0กม.`;
const times = (n: number) => `${number(n)}\u00a0ครั้ง`;

const TOWNS: Record<string, string> = towns;
function town(name: string): string {
  if (TOWNS[name]) return TOWNS[name];
  // USGS writes a town abroad with its country. One that is not in the list keeps its Latin letters.
  const [place = "", country] = name.split(", ");
  const own = TH_ABROAD[place] ?? place;
  return country ? `${own} (${TH_COUNTRIES[country] ?? country})` : own;
}

function placeOf(place: string): string {
  const read = readPlace(place);
  return read.direction === null
    ? `ใกล้${town(read.town)}`
    : `ทาง${DIRECTIONS[read.direction] ?? read.direction}ของ${town(read.town)} ${kilometres(read.km)}`;
}

const UNITS: Record<Unit, string> = { minute: "นาที", hour: "ชั่วโมง", day: "วัน", month: "เดือน", year: "ปี" };

function formatSpan(seconds: number): string {
  const { count, unit } = spanOf(seconds);
  return count === 0 ? "ไม่ถึงหนึ่งนาที" : `${count}\u00a0${UNITS[unit]}`;
}
const timeAgo = (time: number, now: number) =>
  spanOf(now - time).count === 0 ? "เมื่อสักครู่" : `เมื่อ ${formatSpan(now - time)}ที่แล้ว`;

const depthOf = (depth: number | null) => (depth === null ? "ไม่ทราบความลึก" : `ลึก\u00a0${kilometres(depth)}`);

const describeQuake = (quake: Earthquake) => `แผ่นดินไหวขนาด\u00a0${magnitude(quake.magnitude)} ${placeOf(quake.place)}`;

const describeDistance = (quake: Point, city: City) =>
  `ห่างจาก${town(city.name)} ${kilometres(Math.round(distanceKm(city, quake)))}`;

const describePosition = ({ zone, nearBorder }: Earthquake): string | null =>
  zone === "offshore" ? "ในทะเล" : nearBorder ? "ใกล้ชายแดน" : zone === "abroad" ? "นอกประเทศ" : null;

const describeNote = (quake: Earthquake, city: City | null | undefined) =>
  [city && describeDistance(quake, city), describePosition(quake)].filter(Boolean).join(" ");

function describeReports(quake: Earthquake): string {
  if (quake.felt > 0) return `มี ${number(quake.felt)}\u00a0คนแจ้ง USGS ว่ารู้สึกได้`;
  return couldReport(quake) ? "ยังไม่มีใครแจ้ง USGS ว่ารู้สึกได้" : "";
}

const DEPTH_WORDS: Record<DepthKind, string> = {
  shallow: "ลึกน้อยกว่า\u00a030\u00a0กม.",
  middle: "ลึก\u00a030 ถึง\u00a070\u00a0กม.",
  deep: "ลึกกว่า\u00a070\u00a0กม.",
};

function describeResult(found: number, { from, to, magnitude, depth, near }: Filters, thisYear: number): string {
  const years =
    from === to
      ? `ในปี\u00a0${yearName(from)}`
      : to === thisYear
        ? `ตั้งแต่ปี\u00a0${yearName(from)}`
        : `ตั้งแต่ปี\u00a0${yearName(from)} ถึง\u00a0${yearName(to)}`;
  // No space after the first word, because the next one belongs to it.
  const words = [
    magnitude && `ขนาด\u00a0${magnitude}\u00a0ขึ้นไป`,
    depth && DEPTH_WORDS[depth],
    near && `ในระยะ ${kilometres(NEAR_KM)} จาก${town(near.name)}`,
    years,
    found > 0 && `รวม ${times(found)}`,
  ];
  return (found === 0 ? "ไม่พบแผ่นดินไหว" : "แผ่นดินไหว") + words.filter(Boolean).join(" ");
}

function describeHowUsual({ others, asStrong, typicalMagnitude }: Usual): string {
  const where = `ในระยะ ${kilometres(NEARBY_KM)} ${SINCE}`;
  if (others === 0) return `ไม่มีแผ่นดินไหวครั้งอื่นในรายการ ${where}`;
  const listed = `มีแผ่นดินไหวครั้งอื่นในรายการอีก ${times(others)} ${where}`;
  if (asStrong === 0) return `${listed} ครั้งนี้แรงที่สุด`;
  return `${listed} ในจำนวนนี้ ${times(asStrong)}แรงเท่ากับหรือแรงกว่าครั้งนี้ ขนาดที่พบโดยทั่วไปคือ\u00a0${magnitude(typicalMagnitude!)}`;
}

function describeWhatFollowed({ main, before, after }: Group): string {
  const first = before.at(-1);
  const span = first && formatSpan(main.time - first.time);
  const later =
    after.length > 0 &&
    `หลังจากนั้นมีแผ่นดินไหวเกิดตามมาในบริเวณใกล้เคียงอย่างน้อย ${times(after.length)} แรงที่สุดขนาด\u00a0${magnitude(strongest(after, 1)[0]!.magnitude)}`;
  const earlier =
    first &&
    (before.length === 1
      ? `มีแผ่นดินไหวที่เบากว่า 1\u00a0ครั้งเกิดก่อนหน้านี้ ${span}`
      : `มีแผ่นดินไหวที่เบากว่า ${times(before.length)}เกิดในช่วง ${span}ก่อนหน้านี้`);
  return [later, earlier].filter(Boolean).join(" ");
}

function describeDepth({ depth, source }: Earthquake): string {
  if (depth === null) return "USGS ไม่ทราบว่าแผ่นดินไหวครั้งนี้ลึกเท่าใด";
  const effect =
    depth < 30
      ? "แผ่นดินไหวตื้นทำให้พื้นดินที่อยู่ด้านบนโดยตรงสั่นแรงที่สุด"
      : depth <= 70
        ? "ที่ความลึกนี้ พื้นดินด้านบนโดยตรงจะสั่นเบากว่าแผ่นดินไหวตื้นที่มีขนาดเท่ากัน"
        : "แผ่นดินไหวลึกมักรู้สึกได้ในที่ไกล แต่พื้นดินด้านบนโดยตรงจะสั่นเบากว่า";
  return isAssumedDepth(depth) && !source ? `${effect} เมื่อวัดความลึกไม่ได้ USGS มักระบุเป็น ${kilometres(depth)}` : effect;
}

const PERIOD_WORDS: Record<Period, string> = {
  "1y": "ในรอบ 1\u00a0ปีที่ผ่านมา",
  "10y": "ในรอบ 10\u00a0ปีที่ผ่านมา",
  all: SINCE,
};

const NAME = "ประเทศไทย";
const SITE = "แผ่นดินไหวในประเทศไทย";

/** Only for Thailand. No native reader has checked it yet, see docs/thai.md. */
export function th({ id, timeZone }: Region): Words {
  if (id !== "th") throw new Error(`Nobody has written ${id} in Thai`);

  function formatTime(time: number): string {
    const { year, month, day, clock } = momentOf(time, timeZone);
    return `${day}\u00a0${MONTHS[month]} ${yearName(year)} เวลา\u00a0${clock}\u00a0น.`;
  }

  function formatDay(time: number): string {
    const { year, month, day } = momentOf(time, timeZone);
    return `${day}\u00a0${SHORT_MONTHS[month]}\u00a0${yearName(year)}`;
  }

  function describeDetails(quake: Earthquake, city: City | null): string {
    return [
      formatTime(quake.time),
      depthOf(quake.depth),
      describePosition(quake),
      city && describeDistance(quake, city),
      describeReports(quake),
    ]
      .filter(Boolean)
      .join(" ");
  }

  return {
    lang: "th",
    region: id,
    country: NAME,
    plain: String,
    year: yearName,
    yearsAhead: YEARS_AHEAD,
    comma: " ",
    number,
    magnitude,
    shortMonth: (month) => SHORT_MONTHS[month]!,
    formatTime,
    formatDay,
    formatSpan,
    timeAgo,
    after: (n, unit) => `${n}\u00a0${UNITS[unit]}`,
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
        before: `เกิด${quake.time < main.time ? "ก่อน" : "หลัง"}ครั้งที่แรงกว่า ${span}: `,
        name: describeQuake(main),
        after: " ทั้งสองครั้งน่าจะเกี่ยวข้องกัน",
      };
    },

    site: {
      name: SITE,
      titles: `%s | ${SITE}`,
      description: `แผ่นดินไหวล่าสุดในประเทศไทยและบริเวณใกล้เคียง และทุกครั้งที่มีในรายการ${SINCE}`,
      skip: "ข้ามไปยังเนื้อหา",
      menu: "เมนูหลัก",
      now: "ล่าสุด",
      near: "ใกล้ฉัน",
      history: "ย้อนหลัง",
      safety: "ควรทำอย่างไร",
      safetyNow: "ตอนนี้ควรทำอย่างไร",
      footer:
        "ข้อมูลแผ่นดินไหวจากกรมอุตุนิยมวิทยาและสำนักงานสำรวจธรณีวิทยาสหรัฐฯ (USGS) ชื่อเมืองจาก GeoNames คุณอาจรู้สึกถึงแรงสั่นสะเทือนที่ไม่ปรากฏในเว็บนี้ เว็บนี้ไม่ใช่บริการเตือนภัย",
    },

    common: {
      magnitude: "ขนาด",
      depth: "ความลึก",
      depths: { shallow: "น้อยกว่า 30\u00a0กม.", middle: "30 ถึง 70\u00a0กม.", deep: "มากกว่า 70\u00a0กม." },
      yourCity: "เมืองของคุณ",
      choose: "เลือก",
      seeHowFar: "ดูว่าอยู่ไกลแค่ไหน",
      open: "เปิดแผ่นดินไหวครั้งนี้",
      earlier: "ก่อนหน้า",
      later: "ถัดไป",
      tryAgain: "ลองอีกครั้ง",
      since1900: SINCE,
      incomplete: "รายการในอดีตไม่ครบถ้วน จุดที่มากขึ้นไม่ได้แปลว่าเกิดแผ่นดินไหวมากขึ้น",
      loading: "กำลังโหลดแผ่นดินไหว…",
      listFailed: "โหลดแผ่นดินไหวไม่สำเร็จ",
      historyFailed: `โหลดแผ่นดินไหว${SINCE}ไม่สำเร็จ`,
      checkConnection: "ตรวจสอบการเชื่อมต่อ แล้วลองอีกครั้ง",
      notLive: "ไม่มีข้อมูลสดในขณะนี้",
      listSavedOn: (time) => `ติดต่อ USGS ไม่ได้ รายการนี้บันทึกไว้เมื่อ ${formatTime(time)} จึงยังไม่มีแผ่นดินไหวที่ใหม่กว่านั้น`,
      gap: "แผ่นดินไหวเบาบางครั้งหายไป",
      gapSince: (time) =>
        `ตั้งแต่ ${formatTime(time)} บางครั้งที่มีเฉพาะในรายการของกรมอุตุนิยมวิทยาอาจหายไป รายการจาก USGS ยังอยู่ครบ`,
      earthquakes: "แผ่นดินไหว",
    },

    now: {
      latest: (time, now) => `แผ่นดินไหวล่าสุดเกิด${timeAgo(time, now)} วันที่ ${formatTime(time)} ตามเวลาประเทศไทย`,
      strong(quake: Earthquake, since: Catalogue, now: number) {
        return [
          `เกิด${timeAgo(quake.time, now)} วันที่ ${formatTime(quake.time)} ตามเวลาประเทศไทย`,
          quake.depth !== null && depthOf(quake.depth),
          since.length === 0
            ? "อาจมีแผ่นดินไหวตามมาอีก"
            : `หลังจากนั้นเกิดอีก ${times(since.length)} แรงที่สุดขนาด\u00a0${magnitude(strongest(since, 1)[0]!.magnitude)}`,
        ]
          .filter(Boolean)
          .join(" ");
      },
      checked: (time, now) =>
        `ตรวจสอบกับ USGS และกรมอุตุนิยมวิทยา${timeAgo(time, now)} แผ่นดินไหวครั้งใหม่อาจใช้เวลาสักพักจึงจะปรากฏ`,
      count: (n, period) => `แผ่นดินไหว ${times(n)} ${PERIOD_WORDS[period]}`,
      mostly: `ตั้งแต่ปี\u00a0${yearName(2026)} มีแผ่นดินไหวเบาจากรายการของกรมอุตุนิยมวิทยาด้วย หลายครั้งเบาเกินกว่าจะรู้สึกได้`,
      periodShown: "ช่วงเวลาที่แสดง",
      periods: { "1y": "1\u00a0ปี", "10y": "10\u00a0ปี", all: SINCE },
      loadingHistory: `กำลังโหลดแผ่นดินไหว${SINCE}…`,
      theLatest: "แผ่นดินไหวล่าสุด",
      strongestThisWeek: "แรงที่สุดในสัปดาห์นี้",
      under: "ใต้พื้นดิน",
      underText: undefined,
      underNote:
        "ความลึกในภาพถูกยืดออกเพื่อให้มองเห็นได้ เมื่อวัดความลึกไม่ได้ USGS มักระบุเป็น 10 หรือ 35\u00a0กม. แผ่นดินไหวบางส่วนจึงเรียงเป็นชั้นเรียบ",
      latestList: "ล่าสุด",
      strongestList: (period) => `แรงที่สุด${PERIOD_WORDS[period]}`,
      searchAll: `ค้นหาแผ่นดินไหวทั้งหมด${SINCE}`,
      nothingListed: `USGS ไม่มีแผ่นดินไหวในประเทศไทยหรือบริเวณใกล้เคียงในรายการ${SINCE}`,
      nothingListedText: "คุณอาจเคยรู้สึกถึงแผ่นดินไหวก็ได้ ในประเทศส่วนใหญ่ รายการไม่มีแผ่นดินไหวเบา",
    },

    plots: {
      axis: "แผนที่ประเทศไทยข้างเส้นเวลา ทั้งสองภาพใช้แกนเหนือใต้เดียวกัน รายการด้านล่างมีแผ่นดินไหวชุดเดียวกัน",
      local: "แผนที่บริเวณโดยรอบข้างเส้นเวลา ทั้งสองภาพใช้แกนเหนือใต้เดียวกัน",
      across:
        "แผนที่ประเทศไทยเหนือเส้นเวลา ทั้งสองภาพใช้แกนตะวันตกตะวันออกเดียวกัน ครั้งใหม่ที่สุดอยู่ด้านบน รายการด้านล่างมีแผ่นดินไหวชุดเดียวกัน",
      depth: "แผนที่ประเทศไทยวางราบ แผ่นดินไหวแต่ละครั้งอยู่ใต้พื้นผิวตามความลึก",
      section: "ภาพตัดพื้นดินจากตะวันตกไปตะวันออก แผ่นดินไหวแต่ละครั้งอยู่ตามความลึก",
      named: `แผ่นดินไหวเชียงราย ${yearName(2014)}`,
    },

    page: {
      notFound: "ไม่พบแผ่นดินไหว",
      description: (quake) =>
        `${formatTime(quake.time)} ตามเวลาประเทศไทย${quake.depth === null ? "" : ` ${depthOf(quake.depth)}`} ดูว่าเกิดที่ไหน ห่างจากเมืองของคุณเท่าใด และมีอะไรเกิดตามมา`,
      imageAlt: "แผ่นดินไหวบนแผนที่ประเทศไทย",
      when: (time, ago) => `${formatTime(time)} ตามเวลาประเทศไทย ${ago}`,
      position: {
        offshore: "เกิดในทะเล",
        border: "เกิดใกล้ชายแดน จึงอาจอยู่อีกฝั่งหนึ่ง",
        abroad: "เกิดในประเทศเพื่อนบ้าน",
      },
      savedOn: (time) => `ติดต่อ USGS ไม่ได้ นี่คือข้อมูลที่ทราบเมื่อ ${formatTime(time)}`,
      share: "แชร์",
      copied: "คัดลอกลิงก์แล้ว",
      copyFailed: "คัดลอกไม่สำเร็จ ใช้ที่อยู่ของหน้านี้แทน",
      tellUsgs: "แจ้ง USGS หากคุณรู้สึกได้",
      moreAtUsgs: "ดูเพิ่มเติมที่ USGS",
      moreAtService: "ดูรายการล่าสุดของกรมอุตุนิยมวิทยา",
      whoFelt: "ใครรู้สึกได้บ้าง",
      noReports: "ในเวลานั้นยังแจ้ง USGS ไม่ได้",
      onlyService: "มีเฉพาะในรายการของกรมอุตุนิยมวิทยา จึงไม่มีใครแจ้ง USGS ได้",
      manyDoNot: "หลายคนที่รู้สึกถึงแผ่นดินไหวไม่ได้แจ้ง",
      howUsual: "เกิดบ่อยแค่ไหนในบริเวณนี้",
      beforeAfter: "ก่อนและหลัง",
      alone: "ไม่มีแผ่นดินไหวครั้งอื่นในรายการที่ดูเหมือนจะเกี่ยวข้องกัน",
      followed: (n, isWholeMonth) => `เกิดตามมาอย่างน้อย ${times(n)}${isWholeMonth ? "ใน 30\u00a0วัน" : "จนถึงตอนนี้"}`,
      hereSince1900: (n) => `แผ่นดินไหวบริเวณนี้ ${times(n)} ${SINCE}`,
      rule: "จัดกลุ่มด้วยกฎทั่วไปเรื่องสถานที่และเวลา อาจขาดบางครั้งไป หรือรวมครั้งที่ไม่เกี่ยวข้องกัน",
      within: `ในระยะ ${kilometres(NEARBY_KM)} รายการในอดีตไม่ครบถ้วน จุดที่มากขึ้นจึงไม่ได้แปลว่าเกิดแผ่นดินไหวมากขึ้น`,
      shown: "แผ่นดินไหวที่แสดง",
      whatFollowed: "ที่เกิดตามมา",
      thisOne: "แผ่นดินไหวครั้งนี้",
      below: "ใต้พื้นดินบริเวณนี้",
      belowText:
        "ภาพตัดพื้นดินจากตะวันตกทางซ้ายไปตะวันออก แสดงแผ่นดินไหวชุดเดียวกับแผนที่ ความลึกใช้มาตราส่วนเดียวกับระยะทาง จึงเป็นรูปร่างจริง",
      strongestFollowed: "แรงที่สุดที่เกิดตามมา",
      strongestNearby: `แรงที่สุดในระยะ ${kilometres(NEARBY_KM)} ${SINCE}`,
      noOther: "ไม่มีแผ่นดินไหวครั้งอื่นในรายการบริเวณนี้",
      distances: "ระยะห่างจากเมืองต่าง ๆ",
      isYourCity: "(เมืองของคุณ)",
      km: (km) => kilometres(Math.round(km)),
      allNear: (town) => `แผ่นดินไหวทั้งหมดใกล้${town}`,
    },

    near: {
      title: "แผ่นดินไหวใกล้ฉัน",
      description: "เลือกเมืองในประเทศไทยหรือใช้ตำแหน่งของคุณ แล้วดูแผ่นดินไหวรอบ ๆ",
      ask: "เกิดใกล้แค่ไหน",
      askText: "เลือกเมืองหรือใช้ตำแหน่งของคุณ แล้วดูแผ่นดินไหวรอบ ๆ",
      town: "เมืองหรืออำเภอ",
      typeTown: "เช่น แม่ลาว",
      locate: "ใช้ตำแหน่งของฉัน",
      privacy: "ตำแหน่งของคุณอยู่ในอุปกรณ์นี้เท่านั้น ไม่มีการส่งหรือบันทึก",
      you: "คุณ",
      yourPlace: "คุณ",
      latest: (place, distance) => `แผ่นดินไหวล่าสุดใกล้${place} อยู่ห่างออกไป ${distance}`,
      what: (quake, now) =>
        `${describeQuake(quake)} วันที่ ${formatTime(quake.time)} ตามเวลาประเทศไทย ${timeAgo(quake.time, now)}`,
      nearest: (quake, distance, period) =>
        `ครั้งที่ใกล้ที่สุด${PERIOD_WORDS[period]} อยู่ห่างออกไป ${distance} ขนาด\u00a0${magnitude(quake.magnitude)} เมื่อ ${formatDay(quake.time)}`,
      alsoNearest: (period) => `ครั้งนี้ยังเป็นครั้งที่ใกล้ที่สุด${PERIOD_WORDS[period]}ด้วย`,
      onlyOne: (period) => `เป็นครั้งเดียวในรายการ${PERIOD_WORDS[period]}`,
      none: (place, radius, period) =>
        `ไม่มีแผ่นดินไหวในรายการในระยะ ${kilometres(radius)} จาก${place} ${PERIOD_WORDS[period]}`,
      noneText: `ก่อนปี\u00a0${yearName(2026)} รายการมีแผ่นดินไหวขนาดต่ำกว่า\u00a04 ในบริเวณนี้น้อยมาก คุณอาจรู้สึกถึงครั้งที่ไม่อยู่ในรายการ และครั้งใหม่อาจใช้เวลาสักพักจึงจะปรากฏ`,
      wider: (radius) => `ดูในระยะ ${kilometres(radius)}`,
      radius: "ในระยะ (กม.)",
      period: "ช่วงเวลา",
      count: (n, radius, period) => `แผ่นดินไหว ${times(n)}ในระยะ ${kilometres(radius)} ${PERIOD_WORDS[period]}`,
      orders: { newest: "ใหม่ที่สุด", nearest: "ใกล้ที่สุด", strongest: "แรงที่สุด" },
      km: "กม.",
      away: "ห่างออกไป",
      far: "ดูเหมือนว่าคุณอยู่ไกลจากประเทศไทย",
      farText: "หน้านี้แสดงเฉพาะแผ่นดินไหวในประเทศไทยและบริเวณใกล้เคียง คุณยังเลือกเมืองได้",
      failed: "ใช้ตำแหน่งของคุณไม่ได้",
      failedText: "เบราว์เซอร์ไม่ได้ส่งตำแหน่งมา เลือกเมืองที่ใกล้ที่สุดแทน",
      rough: (km) => `ทราบตำแหน่งของคุณในระยะคลาดเคลื่อนประมาณ ${kilometres(km)}`,
      roughText: "ระยะทางอาจผิดไปได้เท่านั้น เลือกเมืองของคุณเพื่อให้แม่นยำขึ้น",
      map: "แผนที่บริเวณโดยรอบพร้อมวงกลม ข้างเส้นเวลา ทั้งสองภาพใช้แกนเหนือใต้เดียวกัน รายการด้านล่างมีแผ่นดินไหวชุดเดียวกัน",
    },

    // Not shown yet: notifications are only for Myanmar until step 6 of docs/regions.md.
    alerts: {
      page: "การแจ้งเตือน",
      description: "รับการแจ้งเตือนหลังเกิดแผ่นดินไหวใกล้เมืองของคุณ บนโทรศัพท์หรือคอมพิวเตอร์",
      title: (quake, city) => `แผ่นดินไหวขนาด\u00a0${magnitude(quake.magnitude)} ${describeDistance(quake, city)}`,
      body: (quake) => `${placeOf(quake.place)} เมื่อ ${formatTime(quake.time)} ตามเวลาประเทศไทย`,
      heading: "รับข่าวแผ่นดินไหวใกล้คุณ",
      text: "เลือกเมือง เมื่อมีแผ่นดินไหวรอบเมืองนั้นในรายการของ USGS คุณจะได้รับการแจ้งเตือน รวมถึงบนหน้าจอล็อก",
      notAWarning: "การแจ้งเตือนมาถึงหลังการสั่นสะเทือน ไม่ใช่ก่อน USGS ใช้เวลาหลายนาทีกว่าจะลงรายการ บางครั้งหลายชั่วโมง",
      town: "เมืองหรืออำเภอ",
      radius: "ระยะห่าง (กม.)",
      radii: (radius) => (radius === 0 ? "ทั่วประเทศไทย" : `${radius}`),
      magnitude: "ขนาด",
      link: "รับการแจ้งเตือน",
      turnOn: "เปิดการแจ้งเตือน",
      save: "บันทึกการเปลี่ยนแปลง",
      turnOff: "ปิด",
      on: "เปิดการแจ้งเตือนอยู่",
      elsewhere: (city) => `การแจ้งเตือนเป็นของเมือง ${town(city.name)} ถ้าเลือกเมืองที่นี่ จะเปลี่ยนเป็นเมืองนั้น`,
      choice: (radius, least, city) =>
        radius === 0
          ? `ขนาด\u00a0${least}\u00a0ขึ้นไป ทุกแห่งในประเทศไทยและบริเวณใกล้เคียง`
          : `ขนาด\u00a0${least}\u00a0ขึ้นไป ในระยะ ${kilometres(radius)} จาก${town(city.name)}`,
      privacy:
        "เซิร์ฟเวอร์ของเราเก็บที่อยู่ที่ Google, Apple, Mozilla หรือ Microsoft สร้างให้อุปกรณ์นี้ และสิ่งที่คุณเลือกไว้ที่นี่ ไม่เก็บชื่อหรือตำแหน่ง เมื่อปิดการแจ้งเตือน ข้อมูลนี้จะถูกลบ",
      refused: "การแจ้งเตือนถูกปิดกั้น",
      refusedText: "อนุญาตการแจ้งเตือนในการตั้งค่าของเบราว์เซอร์หรือโทรศัพท์ แล้วลองอีกครั้ง",
      settings: "เปิดการตั้งค่า",
      failed: "เปลี่ยนการแจ้งเตือนไม่สำเร็จ",
      failedText: "ตรวจสอบการเชื่อมต่อ แล้วลองอีกครั้ง การตั้งค่าเดิมยังใช้อยู่",
      late: "การแจ้งเตือนล่าช้า",
      lateText: "เซิร์ฟเวอร์ของเราติดต่อ USGS ไม่ได้มาระยะหนึ่งแล้ว ดูแผ่นดินไหวครั้งใหม่ที่สุดได้ในรายการ",
      cannot: "เบราว์เซอร์นี้แสดงการแจ้งเตือนไม่ได้",
      cannotText: "ลองใช้ Chrome, Edge, Firefox หรือ Safari และไม่ใช้หน้าต่างส่วนตัว",
      cannotApp: "โทรศัพท์นี้ใช้การแจ้งเตือนไม่ได้",
      cannotAppText: "การแจ้งเตือนต้องใช้บริการ Google Play",
      iphone: "เพิ่มเว็บนี้ไว้ที่หน้าจอโฮมก่อน",
      iphoneSteps: ["แตะปุ่มแชร์ใน Safari", "เลือก “เพิ่มไปยังหน้าจอโฮม”", "เปิดเว็บจากไอคอนใหม่ แล้วกลับมาที่หน้านี้"],
      iphoneText: "iPhone อนุญาตการแจ้งเตือนด้วยวิธีนี้เท่านั้น และต้องใช้ iOS 16.4 ขึ้นไป",
    },

    history: {
      description: `แผ่นดินไหวทุกครั้งในรายการในประเทศไทยและบริเวณใกล้เคียง${SINCE} ค้นหาตามเมือง ปี ขนาด และความลึก`,
      filter: "กรองแผ่นดินไหว",
      near: "ใกล้",
      anyTown: "ทุกเมือง",
      noTown: "ไม่พบเมืองชื่อนี้ ลองเมืองที่ใหญ่กว่าในบริเวณใกล้เคียง",
      suggestions: "คำแนะนำ",
      from: "ตั้งแต่ปี",
      to: "ถึงปี",
      any: "ทั้งหมด",
      orMore: (least) => `${least} ขึ้นไป`,
      clear: "ล้างตัวกรอง",
      failedText: "ตัวกรองจะใช้ได้อีกครั้งเมื่อโหลดเสร็จ ตรวจสอบการเชื่อมต่อของคุณ",
      nothing: "ไม่มีรายการที่ตรงกับตัวกรองนี้",
      nothingText: "ลองเพิ่มช่วงปี ลดขนาด หรือเลือกเมืองอื่น",
      newestFirst: "ใหม่ที่สุดก่อน",
      strongestFirst: "แรงที่สุดก่อน",
      order: "เรียงตาม",
      newest: "ใหม่ที่สุด",
      strongest: "แรงที่สุด",
      showMore: (n) => `แสดงอีก ${n}\u00a0รายการ`,
      shown: (n, all) => `แสดง ${number(n)} จาก ${number(all)}\u00a0รายการ`,
      grew: "ที่เพิ่มขึ้นคือรายการ ไม่ใช่แผ่นดินไหว",
      grewText: [
        `จนถึงราวปี\u00a0${yearName(1970)} มีการบันทึกเฉพาะแผ่นดินไหวแรงในบริเวณนี้ ต่อมามีเครื่องมือวัดมากขึ้น ครั้งที่เบากว่าจึงเข้ามาอยู่ในรายการ`,
        `ตั้งแต่ปี\u00a0${yearName(2026)} มีรายการของกรมอุตุนิยมวิทยาด้วย ซึ่งมีแผ่นดินไหวเบาหลายร้อยครั้งต่อปี ไม่ได้แปลว่าเกิดแผ่นดินไหวบ่อยขึ้น`,
      ],
      ownScale: "แต่ละคอลัมน์มีมาตราส่วนของตัวเอง",
      decade: "ช่วง 10\u00a0ปี",
      decadeOf: (from, isNow) => (isNow ? `${yearName(from)}–ปัจจุบัน` : `${yearName(from)}–${yearName(from + 9)}`),
      allListed: "ทั้งหมดในรายการ",
      strongOnes: "ขนาด 6 ขึ้นไป",
    },

    // The list itself is only in English. The header uses `search`.
    countries: {
      title: "ทุกประเทศ",
      description: "แผ่นดินไหวในทุกประเทศและดินแดนทั่วโลก จาก USGS",
      text: (n) => `${n} ประเทศและดินแดน แต่ละแห่งมีแผ่นดินไหว${SINCE} เว็บนี้จะเปิดด้วยประเทศที่คุณเลือกที่นี่`,
      search: "ประเทศ",
      example: "เช่น Japan",
      none: "ไม่พบประเทศชื่อนี้",
      noneText: "ลองพิมพ์ชื่อภาษาอังกฤษ หรือเฉพาะตัวอักษรแรก",
      found: (n) => `พบ ${n} ประเทศ`,
      strongest: `ข้างชื่อแต่ละประเทศ: ขนาดและปีของแผ่นดินไหวที่แรงที่สุดในประเทศหรือบริเวณใกล้เคียง${SINCE}`,
      strongestOf: (value, year) => `${magnitude(value)} ในปี ${yearName(year)}`,
      nothing: "ไม่มีในรายการ",
      current: "คุณอยู่ที่นี่",
      borders:
        "เส้นเขตแดนใช้เพื่อแยกแผ่นดินไหวตามประเทศเท่านั้น ข้อมูลมาจาก Natural Earth และไม่ได้บอกว่าพื้นที่ใดควรเป็นของใคร ชื่อประเทศเป็นชื่อภาษาอังกฤษทั่วไปของ Unicode",
    },

    missing: {
      pageTitle: "ไม่พบหน้านี้",
      page: "ไม่มีหน้านี้",
      pageText: "ที่อยู่อาจพิมพ์ผิด",
      quake: "แผ่นดินไหวครั้งนี้ไม่อยู่ในรายการ",
      quakeText: "USGS และกรมอุตุนิยมวิทยาลบรายงานเมื่อพบว่าผิดพลาด หรือที่อยู่อาจพิมพ์ผิด หรือแผ่นดินไหวอยู่ไกลจากประเทศไทยเกินไป",
      notNow: "แสดงแผ่นดินไหวครั้งนี้ไม่ได้ในขณะนี้",
      notNowText: "ติดต่อ USGS ไม่ได้ และแผ่นดินไหวครั้งนี้ไม่อยู่ในรายการที่บันทึกไว้ หากเพิ่งเกิด ลองอีกครั้งในอีกไม่กี่นาที",
      toLatest: "ดูแผ่นดินไหวล่าสุด",
    },
  };
}
