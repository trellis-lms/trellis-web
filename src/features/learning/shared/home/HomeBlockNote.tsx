"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";

/** Stands where one block of a home could not be read; the rest of the page is not affected. */
export function HomeBlockNote({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("common");
  return (
    <div
      role="status"
      className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-5 text-sm text-fg-muted"
    >
      <span>{t("states.blockUnavailable")}</span>
      <Button size="sm" variant="secondary" label={t("actions.retry")} onClick={onRetry} />
    </div>
  );
}
