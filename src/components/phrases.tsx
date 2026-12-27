import { Fragment } from "react";
import { phrasesOf } from "../words/phrases.ts";

/** For headlines and names. A phrase only breaks inside when it is wider than the page. */
export function Phrases({ children }: { children: string }) {
  const phrases = phrasesOf(children);
  if (!phrases) return children;
  return phrases.map(({ text, hasSpace, isLong }, i) => (
    <Fragment key={i}>
      {isLong ? text : <span className="inline-block max-w-full">{text}</span>}
      {hasSpace && " "}
    </Fragment>
  ));
}
