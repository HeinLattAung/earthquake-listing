export type Phrase = {
  text: string;
  hasSpace: boolean;
  /** Half a sentence without a space. It may break inside. */
  isLong?: boolean;
};

/**
 * Browsers and phones may break a Burmese line inside "ပြင်းအား", because it is two words to them, and a Thai one
 * inside the name แม่ลาว. These are the pieces that should stay whole: a line may only break between them.
 * Null when there is nothing to protect.
 */
export function phrasesOf(text: string): Phrase[] | null {
  if (/[ก-๛]/.test(text)) return split(markThai(text)).map((each) => ({ ...each, isLong: lengthOf(each.text) > 22 }));
  // After a hyphen.
  return /[က-႟]/.test(text) ? split(text.replace(/([က-႟]-)/g, "$1\n")) : null;
}

/** "\n" marks a place without a space where a line may break. Not \s, because a number stays with its unit. */
function split(marked: string): Phrase[] {
  // A lookbehind would be shorter, but iPhones before iOS 16.4 cannot read it.
  const parts = marked.split(/([ \n])/);
  return parts.flatMap((part, i) => (i % 2 === 0 ? { text: part, hasSpace: parts[i + 1] === " " } : []));
}

/** Thai has no space between "north" and "of Pai", or "earthquake" and "magnitude 5". Only after a direction, because the town เชียงของ ends with "of". */
const markThai = (text: string) =>
  text
    .replace(/(เหนือ|ใต้|ตะวันออก|ตะวันตก)(?=ของ|ค่อน)/g, "$1\n")
    .replace(/([^ ])(?=ใกล้)/g, "$1\n")
    .replace(/^แผ่นดินไหว(?=ขนาด)/, "$&\n");

/** Without the marks above and below, which take no room. */
const lengthOf = (text: string) => text.replace(/\p{M}/gu, "").length;
