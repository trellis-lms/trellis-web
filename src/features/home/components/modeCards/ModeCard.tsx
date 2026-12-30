import type { ReactNode } from "react";
import { cn } from "@/ui/lib/cn";

/** One card of the rail: a title, a sentence, and something to try pinned to the bottom. */
export function ModeCard({
  title,
  body,
  className,
  children,
}: {
  title: string;
  body: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <li className={cn("flex min-h-88 w-75 shrink-0 snap-center flex-col rounded-dialog p-5", className)}>
      <h3 className="text-xl leading-tight font-bold text-fg">{title}</h3>
      <p className="mt-1.5 text-base text-fg">{body}</p>
      <div className="mt-auto pt-5">{children}</div>
    </li>
  );
}
