import { cn } from "cn";
import { Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

type NoticeProps = {
  /** "problem" is announced at once, "info" when the screen reader is free. */
  kind?: "info" | "problem";
  title: ReactNode;
  children?: ReactNode;
  /** The one useful next step. */
  action?: ReactNode;
  className?: string;
};

/** Something the visitor should know. No red: here red means an earthquake. */
export function Notice({ kind = "info", title, children, action, className }: NoticeProps) {
  const Icon = kind === "problem" ? TriangleAlert : Info;
  return (
    <div
      role={kind === "problem" ? "alert" : "status"}
      className={cn("flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-control py-3", className)}
    >
      <div className="flex min-w-0 flex-1 basis-72 gap-3">
        <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div className="min-w-0">
          <p className="font-strong">{title}</p>
          {children && <p className="max-w-[65ch] text-soft">{children}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}
