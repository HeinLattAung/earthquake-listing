"use client";

import { cn } from "cn";
import { Bell } from "lucide-react";
import Link from "next/link";
import { buttonStyle } from "../../components/ui/button-style.ts";
import { useWords } from "../../components/words.tsx";
import { pathIn } from "../../words/langs.ts";

export function AlertsLink({ className }: { className?: string }) {
  const t = useWords();
  return (
    <Link href={pathIn(t, "/notifications")} className={cn(buttonStyle({ kind: "outline" }), className)}>
      <Bell aria-hidden className="size-4.5" />
      {t.alerts.link}
    </Link>
  );
}
