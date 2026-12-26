"use client";

import { useWords } from "./words.tsx";

export function SiteFooter() {
  return (
    <footer className="wrap">
      <p className="type-small max-w-none border-t border-line pt-6 pb-12 text-soft">
        <span className="block max-w-[80ch]">{useWords().site.footer}</span>
      </p>
    </footer>
  );
}
