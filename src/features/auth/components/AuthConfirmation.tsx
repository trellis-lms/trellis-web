import type { ReactNode } from "react";
import { Icon } from "@astryxdesign/core/Icon";
import { MailCheck } from "@/ui/icons/lucide";

/** Replaces a form once its job is done ("Check your email"), with the next step under it. */
export function AuthConfirmation({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div
      role="status"
      className="flex flex-col items-start gap-4 rounded-card border border-border bg-surface p-6"
    >
      <span
        aria-hidden
        className="grid size-11 place-items-center rounded-control bg-success-subtle text-success"
      >
        <Icon icon={MailCheck} size="md" />
      </span>
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-fg">{title}</h2>
        <p className="text-sm text-fg-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}
