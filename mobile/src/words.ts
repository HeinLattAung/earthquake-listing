import type { Lang } from "../../src/words/langs.ts";

/** Only what the website does not say. Everything else is in src/words of the website. */
const en = {
  close: "Close",
  back: "Back",
  noCity: "No city",
  /** The website says "the browser" and "this site" here. */
  noLocation: "The phone did not share it. Choose the nearest town instead.",
  far: (country: string) =>
    `This list only has earthquakes in and around ${country}. You can choose another country at the top.`,
  /** The first time the app opens. */
  starting: "Loading your country",
  chooseCountry: "Choose your country",
  chooseCountryText: "You can change it later at the top of the screen.",
  noCountry: "Your country could not be loaded",
  loadingCountry: (name: string) => `Loading ${name}`,
  countryFailed: (name: string) => `${name} could not be loaded`,
};
const my: typeof en = {
  close: "ပိတ်ရန်",
  back: "နောက်သို့",
  noCity: "မြို့ မရွေးပါ",
  noLocation: "ဖုန်းက တည်နေရာကို မပေးပါ။ အနီးဆုံးမြို့ကို ရွေးပါ။",
  far: (country) => `ဤစာရင်းတွင် ${country}နှင့် အနီးတစ်ဝိုက်ရှိ ငလျင်များသာ ပါပါသည်။ အပေါ်တွင် အခြားနိုင်ငံကို ရွေးနိုင်ပါသည်။`,
  starting: "သင့်နိုင်ငံကို ဖွင့်နေပါသည်",
  chooseCountry: "သင့်နိုင်ငံကို ရွေးပါ",
  chooseCountryText: "နောက်မှ မျက်နှာပြင်၏ အပေါ်တွင် ပြောင်းနိုင်ပါသည်။",
  noCountry: "သင့်နိုင်ငံကို ဖွင့်၍မရပါ",
  loadingCountry: (name) => `${name} ကို ဖွင့်နေပါသည်`,
  countryFailed: (name) => `${name} ကို ဖွင့်၍မရပါ`,
};
const th: typeof en = {
  close: "ปิด",
  back: "กลับ",
  noCity: "ไม่เลือกเมือง",
  noLocation: "โทรศัพท์ไม่ได้ให้ตำแหน่ง เลือกเมืองที่ใกล้ที่สุดแทน",
  far: (country) => `รายการนี้มีเฉพาะแผ่นดินไหวใน${country}และบริเวณใกล้เคียง เลือกประเทศอื่นได้ที่ด้านบน`,
  starting: "กำลังโหลดประเทศของคุณ",
  chooseCountry: "เลือกประเทศของคุณ",
  chooseCountryText: "เปลี่ยนภายหลังได้ที่ด้านบนของหน้าจอ",
  noCountry: "โหลดประเทศของคุณไม่สำเร็จ",
  loadingCountry: (name) => `กำลังโหลด ${name}`,
  countryFailed: (name) => `โหลด ${name} ไม่สำเร็จ`,
};
export const appWords: Record<Lang, typeof en> = { en, my, th };
