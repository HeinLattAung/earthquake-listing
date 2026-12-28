"use client";

import { useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import type { EarlyTouch } from "./early-script.ts";

/**
 * Does what the reader touched before the scripts of the page had loaded. On a slow connection that takes seconds,
 * and React never hears of it by itself. Belongs at the end of the page.
 */
export function EarlyTouches() {
  useLayoutEffect(() => {
    // From here on, React hears every click. A click can also be what woke it up, and then React does it as well.
    const clicks = (window.earlyTouches ?? []).filter(({ event }) => event.type === "click" && event !== window.event);
    // A moment later the page also knows what only the browser can tell it, such as the saved town.
    const timer = setTimeout(() => {
      const touches = window.earlyTouches ?? [];
      window.earlyTouches = null;
      for (const touch of lastOfEach(touches.filter((each) => each.event.type !== "click" || clicks.includes(each))))
        if (touch.target.isConnected) repeat(touch);
    });
    return () => clearTimeout(timer);
  }, []);
  return null;
}

/** Each event sees what the one before has changed. */
const send = (target: HTMLElement, event: Event) => flushSync(() => target.dispatchEvent(event));

/** Someone who touches a button three times because nothing happens wants it once. Of a text, the last letter counts. */
const lastOfEach = (touches: EarlyTouch[]) =>
  touches.filter(({ target }, i) => !touches.slice(i + 1).some((later) => later.target === target));

function repeat({ target, value }: EarlyTouch) {
  if (target instanceof HTMLSelectElement) {
    target.value = value;
    send(target, new Event("change", { bubbles: true }));
  } else if (target instanceof HTMLInputElement && target.type === "radio") {
    // Already chosen, so another click alone would change nothing.
    target.checked = false;
    flushSync(() => target.click());
  } else if (target instanceof HTMLInputElement) {
    type(target, value);
  } else {
    flushSync(() => target.click());
  }
}

/** As if it was typed now. */
function type(field: HTMLInputElement, text: string) {
  const { selectionStart, selectionEnd } = field;
  // React compares with the last value that was set on the field itself, and ignores a text that it already knows.
  field.value = `${text} `;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, text);
  send(field, new Event("input", { bubbles: true }));
  if (field === document.activeElement) field.setSelectionRange(selectionStart, selectionEnd);
  // The reader has already left it.
  else send(field, new FocusEvent("focusout", { bubbles: true }));
}
