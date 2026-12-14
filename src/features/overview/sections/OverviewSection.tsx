"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
export function OverviewSection({
  title,
  state,
  empty,
  children,
  onRetry,
}: {
  title: string;
  state: ScreenState;
  empty: ReactNode;
  children?: ReactNode;
  onRetry: () => void;
}) {
  const t = useTranslations("overview");
  return (
    <section
      className="min-w-0 rounded-card border border-border bg-surface p-6"
      aria-busy={state === SCREEN_STATES.LOADING}
    >
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {state === SCREEN_STATES.LOADING ? (
        <Skeleton className="h-32 w-full rounded-control" />
      ) : state === SCREEN_STATES.ERROR ? (
        <div role="alert" className="space-y-3">
          <p className="text-sm text-fg-muted">{t("states.error")}</p>
          <Button label={t("retry")} onClick={onRetry} />
        </div>
      ) : state === SCREEN_STATES.NOT_FOUND ? (
        <p className="text-sm text-fg-muted">{t("states.notFound")}</p>
      ) : state === SCREEN_STATES.EMPTY ? (
        empty
      ) : (
        children
      )}
    </section>
  );
}
