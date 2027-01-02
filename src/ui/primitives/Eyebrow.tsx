import type { ReactNode } from "react";
import { cn } from "../lib/cn";

/** The small label over a heading, the same pill `PageHero` opens with. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 rounded-control border border-border bg-surface px-3 py-1 text-xs font-semibold text-fg-brand",
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-brand" />
      {children}
    </p>
  );
}
