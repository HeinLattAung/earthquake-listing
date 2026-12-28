import type { Lang } from "../../src/words/langs.ts";

/** Only what the website does not say. Everything else is in src/words of the website. */
const en = {
  close: "Close",
  back: "Back",
  noCity: "No city",
  /** The website says "the browser" and "this site" here. */
  noLocation: {
    refused: "This app may not use it. Allow Location in the settings, then try again, or choose the nearest town.",
    off: "Location, or the phone's Location Accuracy, is switched off. Turn it on, or choose the nearest town.",
    failed:
      "The phone could not find it. Check that Wi-Fi or mobile data is on and try again, or choose the nearest town.",
  },
  switchOn: "Turn on location",
  far: (country: string) =>
    `This list only has earthquakes in and around ${country}. You can choose another country at the top.`,
  /** The first time the app opens. */
  starting: "Loading your country",
  chooseCountry: "Choose your country",
  chooseCountryText: "You can change it later at the top of the screen.",
  noCountry: "Your country could not be loaded",
  loadingCountry: (name: string) => `Loading ${name}`,
  countryFailed: (name: string) => `${name} could not be loaded`,
  /** For a screen reader, instead of the map. */
  map: (country: string) => `Map of ${country} with its earthquakes. The table below has the same ones.`,
  /** The same for the surroundings of one place. */
  mapAround: "Map of the surroundings with a circle. The table below has the same earthquakes.",
  size: "Size",
  place: "Place",
  away: "Distance",
  /** Above the timeline, and what a screen reader says instead of it. */
  byTime: "By time and magnitude",
  byTimeText: "Timeline of these earthquakes by magnitude. The table below has the same ones.",
  when: "When",
  /** Said after the title of a column. */
  sort: "Sort",
};
const my: typeof en = {
  close: "ပိတ်ရန်",
  back: "နောက်သို့",
  noCity: "မြို့ မရွေးပါ",
  noLocation: {
    refused: "ဤအက်ပ်ကို တည်နေရာ သုံးခွင့် မပေးထားပါ။ ဆက်တင်များတွင် ခွင့်ပြုပြီး ထပ်စမ်းပါ။ သို့မဟုတ် အနီးဆုံးမြို့ကို ရွေးပါ။",
    off: "ဖုန်း၏ တည်နေရာ သို့မဟုတ် Location Accuracy ကို ပိတ်ထားပါသည်။ ဖွင့်ပါ။ သို့မဟုတ် အနီးဆုံးမြို့ကို ရွေးပါ။",
    failed: "ဖုန်းက တည်နေရာကို ရှာမတွေ့ပါ။ Wi-Fi သို့မဟုတ် မိုဘိုင်းဒေတာ ဖွင့်ထားခြင်း ရှိမရှိ စစ်ပြီး ထပ်စမ်းပါ။ သို့မဟုတ် အနီးဆုံးမြို့ကို ရွေးပါ။",
  },
  switchOn: "တည်နေရာ ဖွင့်ရန်",
  far: (country) => `ဤစာရင်းတွင် ${country}နှင့် အနီးတစ်ဝိုက်ရှိ ငလျင်များသာ ပါပါသည်။ အပေါ်တွင် အခြားနိုင်ငံကို ရွေးနိုင်ပါသည်။`,
  starting: "သင့်နိုင်ငံကို ဖွင့်နေပါသည်",
  chooseCountry: "သင့်နိုင်ငံကို ရွေးပါ",
  chooseCountryText: "နောက်မှ မျက်နှာပြင်၏ အပေါ်တွင် ပြောင်းနိုင်ပါသည်။",
  noCountry: "သင့်နိုင်ငံကို ဖွင့်၍မရပါ",
  loadingCountry: (name) => `${name} ကို ဖွင့်နေပါသည်`,
  countryFailed: (name) => `${name} ကို ဖွင့်၍မရပါ`,
  map: (country) => `${country}မြေပုံနှင့် ငလျင်များ။ အောက်ရှိ ဇယားတွင်လည်း ပါပါသည်။`,
  mapAround: "စက်ဝိုင်းပါသော အနီးတစ်ဝိုက်မြေပုံ။ အောက်ရှိ ဇယားတွင်လည်း ပါပါသည်။",
  size: "ပြင်းအား",
  place: "နေရာ",
  away: "အကွာ",
  byTime: "အချိန်နှင့် ပြင်းအားအလိုက်",
  byTimeText: "အချိန်နှင့် ပြင်းအားအလိုက် ငလျင်များ။ အောက်ရှိ ဇယားတွင်လည်း ပါပါသည်။",
  when: "အချိန်",
  sort: "စီရန်",
};
const th: typeof en = {
  close: "ปิด",
  back: "กลับ",
  noCity: "ไม่เลือกเมือง",
  noLocation: {
    refused: "แอปนี้ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง อนุญาตในการตั้งค่าแล้วลองอีกครั้ง หรือเลือกเมืองที่ใกล้ที่สุด",
    off: "ตำแหน่งหรือ Location Accuracy ของโทรศัพท์ปิดอยู่ เปิดใช้งาน หรือเลือกเมืองที่ใกล้ที่สุด",
    failed: "โทรศัพท์หาตำแหน่งไม่พบ ตรวจสอบว่าเปิด Wi-Fi หรืออินเทอร์เน็ตมือถืออยู่แล้วลองอีกครั้ง หรือเลือกเมืองที่ใกล้ที่สุด",
  },
  switchOn: "เปิดตำแหน่ง",
  far: (country) => `รายการนี้มีเฉพาะแผ่นดินไหวใน${country}และบริเวณใกล้เคียง เลือกประเทศอื่นได้ที่ด้านบน`,
  starting: "กำลังโหลดประเทศของคุณ",
  chooseCountry: "เลือกประเทศของคุณ",
  chooseCountryText: "เปลี่ยนภายหลังได้ที่ด้านบนของหน้าจอ",
  noCountry: "โหลดประเทศของคุณไม่สำเร็จ",
  loadingCountry: (name) => `กำลังโหลด ${name}`,
  countryFailed: (name) => `โหลด ${name} ไม่สำเร็จ`,
  map: (country) => `แผนที่${country}พร้อมแผ่นดินไหว ตารางด้านล่างมีข้อมูลเดียวกัน`,
  mapAround: "แผนที่บริเวณโดยรอบพร้อมวงกลม ตารางด้านล่างมีข้อมูลเดียวกัน",
  size: "ขนาด",
  place: "สถานที่",
  away: "ระยะห่าง",
  byTime: "ตามเวลาและขนาด",
  byTimeText: "แผ่นดินไหวเหล่านี้ตามเวลาและขนาด ตารางด้านล่างมีข้อมูลเดียวกัน",
  when: "เวลา",
  sort: "เรียงลำดับ",
};
export const appWords: Record<Lang, typeof en> = { en, my, th };
