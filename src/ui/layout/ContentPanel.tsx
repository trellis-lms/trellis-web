import type { ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * The surface every signed-in page sits on, and the page's single `<main>`. Only the shell renders
 * it: a page never picks its own surface, so no page can end up on the bare canvas.
 */
export function ContentPanel({
  header,
  className,
  children,
}: {
  /** The shell's top bar: a row inside the panel, so the page starts at the same left edge. */
  header?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-1 flex-col rounded-card bg-surface", className)}>
      {header}
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
