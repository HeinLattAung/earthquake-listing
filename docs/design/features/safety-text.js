// The advice of the page "What to do", in English and Burmese. Every line names its sources:
// I = IFRC (Red Cross), U = UNICEF Myanmar, R = Ready.gov, E = Earthquake Country Alliance.
// After a change, run: node docs/design/features/write-reader-list.mjs
export const DURING = {
  title: ["Drop. Cover. Hold on.", "ဝပ်ပါ။ ကာပါ။ ကိုင်ထားပါ။"],
  lead: [
    "Stay inside until the shaking stops. Do not run. Keep away from windows, outer walls and heavy things that can fall.",
    "လှုပ်ခတ်မှု ရပ်သည်အထိ အဆောက်အအုံအတွင်း၌သာ နေပါ။ မပြေးပါနှင့်။ ပြတင်းပေါက်၊ အပြင်နံရံနှင့် ပြုတ်ကျနိုင်သော အလေးအပင်များမှ ဝေးဝေးနေပါ။",
    "I U R E",
  ],
  steps: [
    ["Drop", "ဝပ်ပါ", "Get down on your hands and knees, before the shaking throws you down.", "လှုပ်ခတ်မှုကြောင့် လဲမကျမီ လက်နှင့် ဒူးထောက်၍ ဝပ်ပါ။", "I U R E"],
    ["Cover", "ကာပါ", "Get under a strong table. If there is none, cover your head and neck with your arms.", "ခိုင်ခံ့သော စားပွဲအောက်သို့ ဝင်ပါ။ စားပွဲမရှိပါက ဦးခေါင်းနှင့် လည်ပင်းကို လက်မောင်းများဖြင့် ကာပါ။", "I U R E"],
    ["Hold on", "ကိုင်ထားပါ", "Hold on to the table until the shaking stops. If it moves, move with it.", "လှုပ်ခတ်မှု ရပ်သည်အထိ စားပွဲကို ကိုင်ထားပါ။ စားပွဲ ရွေ့ပါက လိုက်ရွေ့ပါ။", "I U E"],
  ],
  exception: [
    "The one exception: a mud-brick house with a heavy roof",
    "ခြွင်းချက်တစ်ခု– အမိုးလေးသော မြေအုတ်အိမ်",
    "If you are on the ground floor and open space is close, go out at once, quickly and carefully. Then get down, away from the building.",
    "မြေညီထပ်တွင် ရှိနေပြီး အနီးတွင် ကွင်းပြင်ရှိပါက ချက်ချင်း မြန်မြန်နှင့် သတိထား၍ ထွက်ပါ။ ထို့နောက် အဆောက်အအုံနှင့် ဝေးရာတွင် ဝပ်နေပါ။",
    "I E",
  ],
};

/** Name and advice, in both languages. */
export const PLACES = [
  ["In bed", "အိပ်ရာထဲတွင်", "Stay there. Turn face down and cover your head and neck with a pillow.", "အိပ်ရာထဲတွင်သာ နေပါ။ မှောက်၍ ဦးခေါင်းနှင့် လည်ပင်းကို ခေါင်းအုံးဖြင့် ကာပါ။", "I R E"],
  ["In a wheelchair", "ဘီးတပ်ကုလားထိုင်ပေါ်တွင်", "Lock the wheels. Bend forward and cover your head and neck.", "ဘီးများကို လော့ခ်ချပါ။ ရှေ့သို့ ကိုင်း၍ ဦးခေါင်းနှင့် လည်ပင်းကို ကာပါ။", "I R E"],
  ["If you cannot get down", "မဝပ်နိုင်ပါက", "Stay where you are, hold on to something firm and protect your head.", "ရှိသည့်နေရာတွင် နေပါ။ ခိုင်မြဲသော အရာကို ကိုင်၍ ဦးခေါင်းကို ကာပါ။", "I"],
  ["Outside", "အဆောက်အအုံအပြင်တွင်", "Move away from buildings, trees and power lines. Get down and stay there until the shaking stops.", "အဆောက်အအုံ၊ သစ်ပင်နှင့် ဓာတ်ကြိုးများမှ ဝေးရာသို့ သွားပါ။ လှုပ်ခတ်မှု ရပ်သည်အထိ ဝပ်နေပါ။", "I U R"],
  ["In a car", "ကားထဲတွင်", "Stop where it is safe, away from bridges, trees and power lines. Stay in the car until the shaking stops.", "တံတား၊ သစ်ပင်နှင့် ဓာတ်ကြိုးများမှ ဝေးသော ဘေးကင်းရာတွင် ရပ်ပါ။ လှုပ်ခတ်မှု ရပ်သည်အထိ ကားထဲတွင် နေပါ။", "I U R"],
  ["In a tall building", "အထပ်မြင့်အဆောက်အအုံတွင်", "Drop, cover and hold on where you are. Never use the lift.", "ရှိသည့်နေရာတွင် ဝပ်၊ ကာ၊ ကိုင်ထားပါ။ ဓာတ်လှေကားကို လုံးဝ မသုံးပါနှင့်။", "I U"],
];

export const AFTER = [
  ["On the coast, go to high ground at once", "ကမ်းရိုးတန်းတွင် ရှိပါက ကုန်းမြင့်သို့ ချက်ချင်းသွားပါ", "If the shaking was strong, or lasted 20 seconds or more, a tsunami can come within minutes. Go on foot. Do not wait for a warning, and do not go back: waves can keep coming for hours.", "လှုပ်ခတ်မှု ပြင်းထန်ခဲ့ပါက သို့မဟုတ် စက္ကန့် ၂၀ နှင့်အထက် ကြာခဲ့ပါက မိနစ်ပိုင်းအတွင်း ဆူနာမီ လာနိုင်ပါသည်။ ခြေလျင် သွားပါ။ သတိပေးချက်ကို မစောင့်ပါနှင့်။ လှိုင်းများ နာရီပေါင်းများစွာ ဆက်လာနိုင်သဖြင့် ပြန်မသွားပါနှင့်။", "I E R"],
  ["Expect more shaking", "ထပ်လှုပ်နိုင်ပါသည်", "Drop, cover and hold on again, every time.", "လှုပ်တိုင်း ထပ်၍ ဝပ်၊ ကာ၊ ကိုင်ထားပါ။", "I U R"],
  ["Look before you move", "မရွှေ့မီ ပတ်ဝန်းကျင်ကို ကြည့်ပါ", "Check yourself and others for injuries. Put on shoes, because there may be broken glass.", "မိမိနှင့် အခြားသူများ ဒဏ်ရာရှိမရှိ စစ်ဆေးပါ။ ဖန်ကွဲစများ ရှိနိုင်သဖြင့် ဖိနပ်စီးပါ။", "I U"],
  ["Leave a damaged building", "ပျက်စီးနေသော အဆောက်အအုံမှ ထွက်ပါ", "Check that the stairs are safe, then use them. Never the lift. Do not go back in until someone qualified has checked the building.", "လှေကား ဘေးကင်းမကင်း စစ်ဆေးပြီးမှ ဆင်းပါ။ ဓာတ်လှေကားကို မသုံးပါနှင့်။ ကျွမ်းကျင်သူက မစစ်ဆေးမချင်း ပြန်မဝင်ပါနှင့်။", "I U R"],
  ["Watch for fire and gas", "မီးနှင့် ဓာတ်ငွေ့ကို သတိထားပါ", "Put out small fires. If you smell gas, go out at once. Do not light a flame, use a switch or use a phone there.", "မီးငယ်များကို ငြှိမ်းပါ။ ဓာတ်ငွေ့နံ့ ရပါက ချက်ချင်း ထွက်ပါ။ ထိုနေရာတွင် မီးမညှိပါနှင့်။ မီးခလုတ်နှင့် ဖုန်းကို မသုံးပါနှင့်။", "I U"],
  ["Keep away from fallen power lines", "ပြုတ်ကျနေသော ဓာတ်ကြိုးများမှ ဝေးဝေးနေပါ", "Do not touch anything that touches them.", "၎င်းတို့နှင့် ထိနေသော အရာများကိုလည်း မထိပါနှင့်။", "I"],
  ["Keep away from steep slopes", "မတ်စောက်သော တောင်စောင်းများမှ ဝေးဝေးနေပါ", "Rocks and earth can slide down, also days later.", "ကျောက်တုံးနှင့် မြေများ ပြိုကျနိုင်ပါသည်။ ရက်အတန်ကြာမှလည်း ပြိုကျနိုင်ပါသည်။", "I"],
  ["If you are trapped", "ပိတ်မိနေပါက", "Send a message, or knock on a pipe or a wall so that people can find you.", "စာတို ပို့ပါ။ သို့မဟုတ် သင့်ကို ရှာတွေ့နိုင်ရန် ပိုက် သို့မဟုတ် နံရံကို ခေါက်ပါ။", "R"],
  ["Send messages, do not call", "ဖုန်းမခေါ်ဘဲ စာတိုပို့ပါ", "They often get through when calls do not. Save your battery.", "ဖုန်းခေါ်၍ မရသည့်အခါ စာတိုသည် ရောက်တတ်ပါသည်။ ဘက်ထရီကို ချွေတာပါ။", "U R"],
];

export const BEFORE = [
  ["Find the safe places", "ဘေးကင်းသော နေရာများကို ရှာထားပါ", "In every room: under a strong table, away from windows and outer walls.", "အခန်းတိုင်းတွင် ခိုင်ခံ့သော စားပွဲအောက်၊ ပြတင်းပေါက်နှင့် အပြင်နံရံမှ ဝေးသော နေရာများ ဖြစ်ပါသည်။", "I U"],
  ["Fix what can fall", "ပြုတ်ကျနိုင်သည်များကို မြဲအောင်လုပ်ပါ", "Fasten tall furniture to the wall. Hang nothing heavy over a bed, and keep beds away from windows.", "မြင့်သော ပရိဘောဂများကို နံရံနှင့် တွဲချည်ပါ။ ကုတင်အပေါ်တွင် အလေးအပင် မချိတ်ပါနှင့်။ ကုတင်ကို ပြတင်းပေါက်မှ ဝေးဝေးထားပါ။", "I"],
  ["Pack a bag for three days", "သုံးရက်စာ အိတ်တစ်လုံး ပြင်ထားပါ", "Water, food, medicine, a torch, batteries, a radio, cash and your documents.", "ရေ၊ အစားအစာ၊ ဆေးဝါး၊ လက်နှိပ်ဓာတ်မီး၊ ဘက်ထရီ၊ ရေဒီယို၊ ငွေသားနှင့် စာရွက်စာတမ်းများ။", "U"],
  ["Agree on a meeting place", "ဆုံရပ်တစ်ခု သတ်မှတ်ထားပါ", "Choose one outside, and decide who tells whom that you are safe.", "အပြင်ဘက်တွင် တစ်နေရာ ရွေးပါ။ ဘေးကင်းကြောင်း မည်သူက မည်သူ့ကို အကြောင်းကြားမည်ကို သတ်မှတ်ပါ။", "I U"],
  ["Practise", "လေ့ကျင့်ပါ", "Do it together, twice a year. In a real earthquake there is no time to think.", "တစ်နှစ်လျှင် နှစ်ကြိမ် အတူတကွ လေ့ကျင့်ပါ။ တကယ်လှုပ်သည့်အခါ စဉ်းစားချိန် မရှိပါ။", "I U"],
];

export const SAFETY = {
  jumpNow: ["During", "လှုပ်နေစဉ်"],
  jumpAfter: ["After", "ရပ်ပြီးနောက်"],
  jumpBefore: ["Before", "မလှုပ်မီ"],
  now: ["While it shakes", "လှုပ်နေစဉ်"],
  places: ["Somewhere else?", "အခြားနေရာတွင် ရှိနေပါက"],
  after: ["When it stops", "လှုပ်ခတ်မှု ရပ်သည့်အခါ"],
  before: ["Before the next one", "နောက်တစ်ကြိမ် မလှုပ်မီ"],
  sources: ["Where this advice comes from", "ဤအကြံပြုချက်များ၏ ရင်းမြစ်များ"],
  sourcesText: [
    "We wrote it in our own words from the advice of the organisations below. It is general advice. If local rescue teams tell you something else, follow them.",
    "အောက်ပါအဖွဲ့အစည်းများ၏ အကြံပြုချက်များကို ကျွန်ုပ်တို့၏ စကားဖြင့် ပြန်ရေးထားပါသည်။ ယေဘုယျအကြံပြုချက်များသာ ဖြစ်သဖြင့် ဒေသခံကယ်ဆယ်ရေးအဖွဲ့များက အခြားနည်း ညွှန်ကြားပါက ၎င်းတို့ကို လိုက်နာပါ။",
  ],
  offline: [
    "This page is saved on your device. It also opens without a connection.",
    "ဤစာမျက်နှာကို သင့်စက်တွင် သိမ်းထားပါသည်။ အင်တာနက်မရှိဘဲလည်း ဖွင့်နိုင်ပါသည်။",
  ],
  unicef: ["UNICEF's advice in Burmese", "UNICEF ၏ မြန်မာဘာသာ အကြံပြုချက်များ"],
};
