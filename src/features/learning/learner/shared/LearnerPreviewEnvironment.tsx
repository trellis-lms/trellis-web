"use client";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  LEARNER_PERSONAS,
  LEARNER_ACCESS,
  LEARNER_OUTCOMES,
} from "@/entities/learning/preview/learnerPreview.constants";
import { SCREEN_STATES } from "@/ui/layout/PageShell";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { LearningShell } from "../../shell/LearningShell";
import { useLearnerPreview } from "./LearnerPreviewContext";
import { LEARNER_PREVIEW_NAV } from "./learnerPreview.navigation";
import { LearnerPracticeScenarios } from "./LearnerPracticeScenarios";
const Provider = dynamic(
  () => import("./LearnerPreviewProvider").then((module) => module.LearnerPreviewProvider),
  { loading: () => <Skeleton className="h-80 w-full rounded-card" /> },
);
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
      <Provider>
        <LearningShell navigation={LEARNER_PREVIEW_NAV}>
          <Workspace>{children}</Workspace>
        </LearningShell>
      </Provider>
    </InternationalizationProvider>
  );
}
function Workspace({ children }: { children: ReactNode }) {
  const t = useTranslations("learnerPractice"),
    preview = useLearnerPreview();
  const state = preview.screen;
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <p className="rounded-control border border-border bg-warning-subtle px-4 py-3 text-xs leading-relaxed">
        {t("banner")}
      </p>
      <details className="rounded-control border border-border bg-canvas p-4">
        <summary className="cursor-pointer text-sm font-medium">{t("scenarios")}</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Selector
            label={t("persona")}
            value={preview.persona}
            onChange={(value) => {
              const next = Object.values(LEARNER_PERSONAS).find((item) => item === value);
              if (next) preview.setPersona(next);
            }}
            options={Object.values(LEARNER_PERSONAS).map((value) => ({
              value,
              label: t(`personas.${value}`),
            }))}
          />
          <Selector
            label={t("access")}
            value={preview.access}
            onChange={(value) => {
              const next = Object.values(LEARNER_ACCESS).find((item) => item === value);
              if (next) preview.setAccess(next);
            }}
            options={Object.values(LEARNER_ACCESS).map((value) => ({
              value,
              label: t(`accessStates.${value}`),
            }))}
          />
          <Selector
            label={t("screen")}
            value={state}
            onChange={(value) => {
              const next = Object.values(SCREEN_STATES).find((item) => item === value);
              if (next) preview.setScreen(next);
            }}
            options={Object.values(SCREEN_STATES).map((value) => ({
              value,
              label: t(`screenStates.${value}`),
            }))}
          />
          <Selector
            label={t("outcome")}
            value={preview.outcome}
            onChange={(value) => {
              const next = Object.values(LEARNER_OUTCOMES).find((item) => item === value);
              if (next) preview.setOutcome(next);
            }}
            options={Object.values(LEARNER_OUTCOMES).map((value) => ({
              value,
              label: t(`outcomes.${value}`),
            }))}
          />
        </div>
        <LearnerPracticeScenarios />
        <Button className="mt-4" size="sm" variant="secondary" label={t("reset")} onClick={preview.reset} />
      </details>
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
