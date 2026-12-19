"use client";
import { useLocale, useTranslations } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { SCREEN_STATES } from "@/ui/layout/PageShell";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { useLearnerPreview } from "./LearnerPreviewContext";
export function LearnerPreviewEnvironment({
  children,
  messages,
}: {
  children: ReactNode;
  messages: ComponentProps<typeof InternationalizationProvider>["messages"];
}) {
  const locale = useLocale();
  return (
    <InternationalizationProvider locale={locale} messages={messages}>
      <Workspace>{children}</Workspace>
    </InternationalizationProvider>
  );
}
function Workspace({ children }: { children: ReactNode }) {
  const t = useTranslations("learnerPractice"),
    preview = useLearnerPreview();
  const state = preview.screen;
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div key={`${preview.persona}:${preview.generation}`} className="min-w-0">
        {state === SCREEN_STATES.LOADING ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full rounded-card" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Skeleton className="h-48 w-full rounded-card" />
              <Skeleton className="h-48 w-full rounded-card" />
            </div>
          </div>
        ) : state === SCREEN_STATES.ERROR ? (
          <ErrorState
            title={t("states.error")}
            description={t("states.errorNote")}
            retryLabel={t("retry")}
            onRetry={() => preview.setScreen(SCREEN_STATES.READY)}
          />
        ) : state === SCREEN_STATES.EMPTY ? (
          <EmptyState title={t("states.empty")} description={t("states.emptyNote")} />
        ) : state === SCREEN_STATES.NOT_FOUND ? (
          <EmptyState title={t("states.notFound")} description={t("states.notFoundNote")} />
        ) : (
          children
        )}
      </div>
    </div>
  );
}
