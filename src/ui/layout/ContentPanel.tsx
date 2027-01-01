import type { ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * The surface every signed-in page sits on, and the page's single `<main>`. Only the shell renders
 * it: a page never picks its own surface, so no page can end up on the bare canvas.
 */
export function ContentPanel({
  header,
  isFlush = false,
  className,
  children,
}: {
  /** The shell's top bar: a row inside the panel, so the page starts at the same left edge. */
  header?: ReactNode;
  /** Focus screens fill the panel themselves, so the panel adds no gutter and does not scroll them. */
  isFlush?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col rounded-card bg-surface",
        isFlush && "min-h-0 overflow-hidden",
        className,
      )}
    >
      {header}
      <main
        data-flush={isFlush || undefined}
        className={cn("min-w-0 flex-1", isFlush ? "flex min-h-0 flex-col" : "px-4 py-6 md:px-6 md:pb-10")}
      >
        {children}
      </main>
    </div>
  );
}
