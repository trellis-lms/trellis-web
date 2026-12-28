import { Icon } from "@astryxdesign/core/Icon";
import type { ReactNode } from "react";
import { CircleAlert } from "@/ui/icons/lucide";

/** Module-level, so React calls it when the message appears and not on every render. */
const focusOnMount = (node: HTMLParagraphElement | null) => node?.focus();

/** A failed sign-in step, announced and focused so keyboard and screen reader users land on it. */
export function AuthAlert({ children }: { children: ReactNode }) {
  return (
    <p
      ref={focusOnMount}
      role="alert"
      tabIndex={-1}
      className="flex items-start gap-2 rounded-control bg-danger-subtle px-3 py-2.5 text-sm text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Icon icon={CircleAlert} size="sm" className="mt-0.5 shrink-0" />
      {children}
    </p>
  );
}
