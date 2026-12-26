import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { type Lang, wordsFor } from "../../../words/words.ts";

/** Any other address. It gives our own "not found" page, in the right language. */
export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  return { title: wordsFor((await params).lang).missing.pageTitle };
}

export default function Missing() {
  notFound();
}
