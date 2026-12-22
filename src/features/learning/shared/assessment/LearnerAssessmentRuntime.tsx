"use client";
import { CountedScoreBadge } from "./CountedScoreBadge";
import { countedResult } from "@/entities/learning/assessment/learnerRounds.selectors";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { Play } from "@/ui/icons/lucide";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useAssessmentRuntime } from "./AssessmentRuntimeContext";
import {
  ATTEMPT_STATES as S,
  RUNTIME_ACTIONS as A,
  SUBMIT_KINDS,
} from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { RuntimeError } from "@/entities/learning/assessment/assessmentRuntime.types";
import { useRouter } from "@/i18n/navigation";
import { requestFullScreen } from "@/shared/lib/fullScreen";
const ATTEMPT_BADGES = {
  [S.ACTIVE]: "info",
  [S.SUBMITTED]: "success",
  [S.EXPIRED]: "warning",
  [S.INVALIDATED]: "error",
} as const;
const attemptBadge = (state: string) =>
  (ATTEMPT_BADGES as Record<string, "info" | "success" | "warning" | "error">)[state] ?? "neutral";

/**
 * The summary of a round for its taker: start or continue, the attempts so far and their results.
 * Answering happens on the exam page at `takeHref`, not here. The page above shows the rules and window.
 */
export function LearnerAssessmentRuntime({ roundId, takeHref }: { roundId: string; takeHref: string }) {
  const runtime = useAssessmentRuntime(),
    t = useTranslations("importFirst.runtime"),
    tPaper = useTranslations("learnerRounds.paper"),
    locale = useLocale() as Locale,
    router = useRouter();
  const [error, setError] = useState<RuntimeError | null>(null),
    [busy, setBusy] = useState(false);
  const shown = runtime.deliveries.filter((s) => s.id === roundId);
  return (
    <section className="min-w-0 space-y-4" aria-label={t("assigned")}>
      {!shown.length ? <EmptyState title={t("empty")} /> : null}
      {shown.map((session) => {
        const active = session.history.find((attempt) => attempt.state === S.ACTIVE);
        const countedId = session.history.length > 1 ? countedResult(session)?.id : undefined;
        const outOfAttempts =
          !active && session.maxAttempts != null && session.history.length >= session.maxAttempts;
        const startLabel = active
          ? tPaper("continue")
          : session.history.length
            ? tPaper("again")
            : tPaper("start");
        return (
          <div key={session.id} className="flex min-w-0 flex-col gap-4">
            <section className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold">{tPaper("title")}</h2>
                <p className="mt-1 text-sm text-fg-muted">
                  {session.restricted
                    ? tPaper("restricted")
                    : outOfAttempts
                      ? tPaper("noAttemptsLeft")
                      : active
                        ? tPaper("inProgressNote")
                        : t("startNote")}
                </p>
                {!outOfAttempts && !session.restricted && session.requireFullScreen ? (
                  <p className="mt-1 text-xs text-fg-muted">{tPaper("fullScreenRequired")}</p>
                ) : null}
                {!outOfAttempts && !session.restricted && session.autoSubmitAfterLeaves !== null ? (
                  <p className="mt-1 text-xs text-fg-muted">
                    {tPaper("autoSubmitRule", { count: session.autoSubmitAfterLeaves })}
                  </p>
                ) : null}
              </div>
              {outOfAttempts ? null : (
                <span className="shrink-0 self-start sm:self-center">
                  <Button
                    variant="primary"
                    icon={<Icon icon={Play} size="sm" />}
                    label={startLabel}
                    isDisabled={busy || session.restricted}
                    isLoading={busy}
                    onClick={async () => {
                      // Full screen is allowed only inside this gesture, so it is asked before anything waits.
                      requestFullScreen();
                      setBusy(true);
                      setError(null);
                      const result = active
                        ? { ok: true as const }
                        : await runtime.run(
                            {
                              kind: A.START,
                              sessionId: session.id,
                              expectedSessionRevision: session.revision,
                            },
                            runtime.generation,
                          );
                      if (result.ok) router.push(takeHref);
                      else setError(result.error);
                      setBusy(false);
                    }}
                  />
                </span>
              )}
            </section>
            {session.history.length ? (
              <section className="min-w-0 space-y-3">
                <h2 className="text-lg font-semibold">{tPaper("attempts")}</h2>
                <ol className="flex min-w-0 flex-col gap-3">
                  {session.history.toReversed().map((attempt) => {
                    const number = session.history.indexOf(attempt) + 1;
                    return (
                      <li
                        key={attempt.id}
                        className="min-w-0 space-y-3 rounded-card border border-border bg-surface p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <p className="flex flex-wrap items-center gap-2 font-semibold">
                              {t("attempt", { number })}
                              <Badge variant={attemptBadge(attempt.state)} label={t(attempt.state)} />
                              {attempt.id === countedId ? <CountedScoreBadge /> : null}
                              {attempt.state === S.ACTIVE && attempt.leaveCount > 0 ? (
                                <Badge
                                  variant="warning"
                                  label={tPaper("leftCount", { count: attempt.leaveCount })}
                                />
                              ) : null}
                            </p>
                            <p className="text-xs text-fg-muted">
                              {[
                                attempt.startedAt
                                  ? tPaper("startedAt", { date: formatDateTime(attempt.startedAt, locale) })
                                  : null,
                                attempt.submittedAt
                                  ? tPaper("submittedAt", {
                                      date: formatDateTime(attempt.submittedAt, locale),
                                    })
                                  : attempt.expiresAt
                                    ? t("expires", { date: formatDateTime(attempt.expiresAt, locale) })
                                    : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </div>
                          {attempt.score !== undefined ? (
                            <span
                              className={`text-2xl font-semibold ${scoreTone(attempt.score, attempt.maximum ?? 0)}`}
                            >
                              {t("score", { score: attempt.score, maximum: attempt.maximum ?? 0 })}
                            </span>
                          ) : attempt.state === S.SUBMITTED ? (
                            <Badge variant="warning" label={tPaper("waiting")} />
                          ) : null}
                        </div>
                        {attempt.state === S.SUBMITTED && attempt.submitKind === SUBMIT_KINDS.LEAVE_LIMIT ? (
                          <p role="status" className="rounded-control bg-warning-subtle p-3 text-sm">
                            {tPaper("autoSubmittedLeave", { count: attempt.leaveCount })}
                          </p>
                        ) : null}
                        {attempt.state === S.SUBMITTED && attempt.submitKind === SUBMIT_KINDS.TIME_UP ? (
                          <p role="status" className="rounded-control bg-warning-subtle p-3 text-sm">
                            {tPaper("autoSubmittedTime")}
                          </p>
                        ) : null}
                        {attempt.state === S.SUBMITTED && attempt.score === undefined ? (
                          <p className="text-sm text-fg-muted">{t("withheld")}</p>
                        ) : null}
                        {attempt.releasedResponses ? (
                          <ol className="list-inside list-decimal text-sm">
                            {attempt.releasedResponses.map((r) => (
                              <li key={r.revisionId} className="whitespace-pre-wrap">
                                {r.text ||
                                  r.structuredText ||
                                  [
                                    ...r.options,
                                    ...(r.pairs?.map((p) => `${p.leftId} → ${p.rightId}`) ?? []),
                                    ...(r.orderedIds ?? []),
                                  ].join(" · ")}
                              </li>
                            ))}
                          </ol>
                        ) : null}
                        {attempt.answers ? (
                          <section>
                            <h4 className="font-medium">{t("answers")}</h4>
                            <ol className="list-inside list-decimal text-sm">
                              {attempt.answers.map((a) => (
                                <li key={a.revisionId}>
                                  {[
                                    ...(a.structuredText ? [a.structuredText] : []),
                                    ...a.options,
                                    ...a.accepted,
                                    ...(!a.structuredText
                                      ? (a.pairs?.map((p) => `${p.leftId} → ${p.rightId}`) ?? [])
                                      : []),
                                    ...(!a.structuredText ? (a.orderedIds ?? []) : []),
                                  ].join(" · ") || t("manual")}
                                </li>
                              ))}
                            </ol>
                          </section>
                        ) : null}
                        {attempt.explanations ? (
                          <section>
                            <h4 className="font-medium">{t("explanations")}</h4>
                            <ol className="list-inside list-decimal text-sm">
                              {attempt.explanations.map((e) => (
                                <li key={e.revisionId} className="whitespace-pre-wrap">
                                  {e.text}
                                </li>
                              ))}
                            </ol>
                          </section>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              </section>
            ) : null}
          </div>
        );
      })}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {t(error)}
        </p>
      ) : null}
    </section>
  );
}
