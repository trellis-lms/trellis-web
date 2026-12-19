"use client";
import { StructuredResponseInput } from "./StructuredResponseInput";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { Play } from "@/ui/icons/lucide";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useAssessmentRuntime } from "./AssessmentRuntimeContext";
import {
  ATTEMPT_STATES as S,
  RUNTIME_ACTIONS as A,
} from "@/entities/learning/assessment/assessmentRuntime.constants";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import type { LearnerDelivery } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import type { RuntimeResponse, RuntimeError } from "@/entities/learning/assessment/assessmentRuntime.types";
import { useWorkspaceNavigation } from "../WorkspaceNavigationContext";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
const ATTEMPT_BADGES = {
  [S.ACTIVE]: "info",
  [S.SUBMITTED]: "success",
  [S.EXPIRED]: "warning",
  [S.INVALIDATED]: "error",
} as const;
const attemptBadge = (state: string) =>
  (ATTEMPT_BADGES as Record<string, "info" | "success" | "warning" | "error">)[state] ?? "neutral";

/** A class round opened from the student's assignments; the page above already shows its rules and window. */
export function LearnerAssessmentRuntime({ roundId }: { roundId: string }) {
  const runtime = useAssessmentRuntime(),
    t = useTranslations("importFirst.runtime"),
    tPaper = useTranslations("learnerRounds.paper"),
    locale = useLocale() as Locale;
  const [error, setError] = useState<RuntimeError | null>(null),
    [busy, setBusy] = useState(false);
  const shown = runtime.deliveries.filter((s) => s.id === roundId);
  return (
    <section className="min-w-0 space-y-4" aria-label={t("assigned")}>
      {!shown.length ? <EmptyState title={t("empty")} /> : null}
      {shown.map((session) => {
        const active = session.history.find((attempt) => attempt.state === S.ACTIVE);
        const outOfAttempts =
          !active && session.maxAttempts != null && session.history.length >= session.maxAttempts;
        const startLabel = active
          ? tPaper("continue")
          : session.history.length
            ? tPaper("again")
            : tPaper("start");
        return (
          <div key={session.id} className="flex min-w-0 flex-col gap-4">
            {!active ? (
              <section className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold">{tPaper("title")}</h2>
                  <p className="mt-1 text-sm text-fg-muted">
                    {session.restricted
                      ? tPaper("restricted")
                      : outOfAttempts
                        ? tPaper("noAttemptsLeft")
                        : t("saveNote")}
                  </p>
                </div>
                {outOfAttempts ? null : (
                  <span className="shrink-0 self-start sm:self-center">
                    <Button
                      variant="primary"
                      icon={<Icon icon={Play} size="sm" />}
                      label={startLabel}
                      isDisabled={busy || session.restricted || outOfAttempts}
                      isLoading={busy}
                      onClick={async () => {
                        setBusy(true);
                        setError(null);
                        const result = await runtime.run(
                          { kind: A.START, sessionId: session.id, expectedSessionRevision: session.revision },
                          runtime.generation,
                        );
                        if (!result.ok) setError(result.error);
                        setBusy(false);
                      }}
                    />
                  </span>
                )}
              </section>
            ) : null}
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
                        {attempt.state === S.ACTIVE && attempt.questions && attempt.responses ? (
                          <RuntimeAnswerForm
                            key={`${attempt.id}:${attempt.revision}:${runtime.generation}`}
                            session={session}
                            attempt={attempt}
                          />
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
                        {attempt.receipt ? (
                          <p className="text-xs break-all text-fg-subtle">
                            {t("receipt", { id: attempt.receipt })}
                          </p>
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
function RuntimeAnswerForm({
  session,
  attempt,
}: {
  session: LearnerDelivery;
  attempt: LearnerDelivery["history"][number];
}) {
  const runtime = useAssessmentRuntime(),
    t = useTranslations("importFirst.runtime"),
    navigation = useWorkspaceNavigation();
  const [responses, setResponses] = useState<RuntimeResponse[]>(() =>
      (attempt.responses ?? []).map((r) => {
        const q = attempt.questions?.find((q) => q.revisionId === r.revisionId);
        return q?.ordering && !r.orderedIds?.length
          ? { ...r, orderedIds: q.ordering.items.map((i) => i.id) }
          : r;
      }),
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<RuntimeError | null>(null),
    [saved, setSaved] = useState(false);
  function change(value: RuntimeResponse) {
    setResponses((rows) => rows.map((r) => (r.revisionId === value.revisionId ? value : r)));
    setSaved(false);
    navigation?.markDirty(LEARNING_ROUTES.learn, true);
  }
  async function apply(kind: typeof A.SAVE | typeof A.SUBMIT | typeof A.RESUME) {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await runtime.run(
      {
        kind,
        sessionId: session.id,
        attemptId: attempt.id,
        expectedRevision: attempt.revision,
        responses,
      },
      runtime.generation,
    );
    if (result.ok) {
      if (kind !== A.RESUME) {
        setSaved(true);
        navigation?.markDirty(LEARNING_ROUTES.learn, false);
      }
    } else setError(result.error);
    setBusy(false);
  }
  function questionContent(q: NonNullable<typeof attempt.questions>[number], index: number) {
    const response = responses.find((r) => r.revisionId === q.revisionId);
    if (!response) return null;
    return (
      <section key={q.revisionId} className="min-w-0 space-y-3">
        {q.passage ? (
          <blockquote className="rounded-control bg-canvas p-3 text-sm whitespace-pre-wrap">
            {q.passage}
          </blockquote>
        ) : null}
        <h4 className="font-medium whitespace-pre-wrap">
          {index + 1}. {q.prompt}
        </h4>
        {q.matching || q.ordering ? (
          <StructuredResponseInput question={q} response={response} onChange={change} disabled={busy} />
        ) : q.options.length ? (
          <fieldset className="space-y-2">
            <legend className="sr-only">{q.prompt}</legend>
            {q.options.map((option) => (
              <CheckboxInput
                key={option.id}
                label={option.text}
                value={response.selectedOptionIds.includes(option.id)}
                isDisabled={busy}
                onChange={(checked) =>
                  change({
                    ...response,
                    selectedOptionIds:
                      q.kind === QUESTION_KINDS.MULTI_CHOICE
                        ? checked
                          ? [...response.selectedOptionIds, option.id]
                          : response.selectedOptionIds.filter((id) => id !== option.id)
                        : checked
                          ? [option.id]
                          : [],
                  })
                }
              />
            ))}
          </fieldset>
        ) : (
          <TextArea
            label={t("response", { number: index + 1 })}
            value={response.text}
            onChange={(text) => change({ ...response, text })}
            isDisabled={busy}
          />
        )}
      </section>
    );
  }
  return (
    <section className="min-w-0 space-y-5">
      <ol className="space-y-5">
        {attempt.questions?.map((q, index) => (
          <li key={q.revisionId}>{questionContent(q, index)}</li>
        ))}
      </ol>
      <p className="text-xs text-fg-muted">{t("saveNote")}</p>
      <footer className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          label={t("save")}
          isDisabled={busy}
          onClick={() => {
            void apply(A.SAVE);
          }}
        />
        <Button
          variant="ghost"
          label={t("resume")}
          isDisabled={busy}
          onClick={() => {
            void apply(A.RESUME);
          }}
        />
        <Button
          variant="primary"
          label={t("submit")}
          isDisabled={busy}
          onClick={() => {
            void apply(A.SUBMIT);
          }}
        />
      </footer>
      {saved ? (
        <p role="status" className="text-sm text-success">
          {t("saved")}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {t(error)}
        </p>
      ) : null}
    </section>
  );
}
