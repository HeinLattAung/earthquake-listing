/**
 * For headlines and names. Browsers may break a Burmese line inside "ပြင်းအား", because it is two words to them.
 * Here a line only breaks at a space or after a hyphen, and inside a phrase only when it is wider than the page.
 */
export function Phrases({ children }: { children: string }) {
  if (!/[က-႟]/.test(children)) return children;
  // Not \s, because a number stays with its unit. "\n" marks the place after a hyphen. A lookbehind would
  // be shorter, but iPhones before iOS 16.4 cannot read it.
  const parts = children.replace(/([က-႟]-)/g, "$1\n").split(/([ \n])/);
  return parts.map((part, i) => {
    if (part === " ") return " ";
    if (part === "\n") return null;
    return (
      <span key={i} className="inline-block max-w-full">
        {part}
      </span>
    );
  });
}
