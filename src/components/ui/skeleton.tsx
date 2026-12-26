import { cn } from "cn";

/** Holds the place of something that is loading. The region around it says so to screen readers. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-waiting rounded-control bg-line", className)} />;
}
