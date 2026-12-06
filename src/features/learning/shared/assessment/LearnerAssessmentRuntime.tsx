"use client";
import { WORKBOOK_ROUTES } from "@/shared/constants/routes/workbook.routes";
import { WorkbookBlocks } from "../workbooks/WorkbookBlocks";
import type { WorkbookProgress } from "@/entities/learning/workbooks/workbook.types";
import { StructuredResponseInput } from "./StructuredResponseInput";
import { Selector } from "@astryxdesign/core/Selector";
import { PRACTICE_CONFIDENCE } from "@/entities/learning/personalization/examPrep.constants";
import { useState } from "react";
import { useTranslations } from "next-intl";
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
export function LearnerAssessmentRuntime({ sessionId }: { sessionId?: string }) {
  const runtime = useAssessmentRuntime(),
    t = useTranslations("importFirst.runtime");
  const [error, setError] = useState<RuntimeError | null>(null),
    [busy, setBusy] = useState(false);
  const tWorkbook = useTranslations("workbooks");
  return (
    <section className="min-w-0 space-y-4" aria-label={t(sessionId ? "personalPractice" : "assigned")}>
      {!sessionId ? (
        <Button variant="secondary" label={tWorkbook("openRevisions")} href={WORKBOOK_ROUTES.revisions} />
      ) : null}
      <h2 className="text-xl font-semibold">{t(sessionId ? "personalPractice" : "assigned")}</h2>
      {!runtime.deliveries.filter((s) => (sessionId ? s.id === sessionId : !s.personalPractice)).length ? (
        <EmptyState title={t("empty")} />
      ) : null}
      {runtime.deliveries
        .filter((s) => (sessionId ? s.id === sessionId : !s.personalPractice))
        .map((session) => (
          <section
            key={session.id}
            className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-4"
          >
            <header>
              <h3 className="text-lg font-semibold break-words">{session.name}</h3>
              {session.pack?.sample ? <p className="text-xs text-fg-muted">{t("samplePractice")}</p> : null}
              <p className="text-sm text-fg-muted">
                {session.className} · {session.title}
              </p>
            </header>
            <p className="text-xs text-fg-muted">
              {t("limits", {
                duration: session.durationMinutes ?? t("unlimited"),
                attempts: session.maxAttempts ?? t("unlimited"),
              })}
            </p>
            {session.opensAt ? (
              <p className="text-xs text-fg-muted">
                {t("window", { opens: session.opensAt, closes: session.closesAt })}
              </p>
            ) : null}
            {session.dueAt ? (
              <p className="text-xs text-fg-muted">
                {t("deadline", { date: session.dueAt, policy: t(session.lateSubmission) })}
              </p>
            ) : null}
            <Button
              variant="primary"
              label={t("start")}
              isDisabled={busy || session.restricted}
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
            <ol className="space-y-4">
              {session.history.map((attempt, index) => (
                <li key={attempt.id} className="min-w-0 space-y-3 border-t border-border pt-4">
                  <p className="font-medium">
                    {t("attempt", { number: index + 1 })} · {t(attempt.state)}
                  </p>
                  <p className="text-xs break-all text-fg-muted">{t("attemptId", { id: attempt.id })}</p>
                  {attempt.expiresAt ? (
                    <p className="text-xs text-fg-muted">{t("expires", { date: attempt.expiresAt })}</p>
                  ) : null}
                  {attempt.state === S.ACTIVE && attempt.questions && attempt.responses ? (
                    <RuntimeAnswerForm
                      key={`${attempt.id}:${attempt.revision}:${runtime.generation}`}
                      session={session}
                      attempt={attempt}
                    />
                  ) : null}
                  {attempt.state !== S.ACTIVE && session.workbook ? (
                    <WorkbookBlocks view={session.workbook} progress={attempt.workbook} />
                  ) : null}
                  {attempt.receipt ? (
                    <p className="text-xs break-all text-fg-muted">{t("receipt", { id: attempt.receipt })}</p>
                  ) : null}
                  {attempt.score !== undefined ? (
                    <p className="font-semibold">
                      {t(session.personalPractice ? "practiceScore" : "score", {
                        score: attempt.score,
                        maximum: attempt.maximum ?? 0,
                      })}
                    </p>
                  ) : attempt.state === S.SUBMITTED ? (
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
              ))}
            </ol>
          </section>
        ))}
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
    tPrep = useTranslations("personalPrep"),
    navigation = useWorkspaceNavigation();
  const [workbook, setWorkbook] = useState<WorkbookProgress>(
    attempt.workbook ?? { checks: [], selfReviews: [] },
  );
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
        ...(session.workbook ? { workbook } : {}),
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
        {session.confidenceAllowed ? (
          <Selector
            label={tPrep("confidenceLabel", { number: index + 1 })}
            value={response.confidence ?? ""}
            isDisabled={busy}
            onChange={(value) =>
              change({
                ...response,
                confidence: Object.values(PRACTICE_CONFIDENCE).find((v) => v === value),
              })
            }
            options={[
              { value: "", label: tPrep("skipConfidence") },
              ...Object.values(PRACTICE_CONFIDENCE).map((value) => ({
                value,
                label: tPrep(`confidence.${value}`),
              })),
            ]}
          />
        ) : null}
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
      {session.workbook ? (
        <WorkbookBlocks
          view={session.workbook}
          progress={workbook}
          onChange={
            busy
              ? undefined
              : (next) => {
                  setWorkbook(next);
                  setSaved(false);
                  navigation?.markDirty(LEARNING_ROUTES.learn, true);
                }
          }
          question={(id) => {
            const index = attempt.questions?.findIndex((q) => q.revisionId === id) ?? -1,
              q = attempt.questions?.[index];
            return q ? questionContent(q, index) : null;
          }}
        />
      ) : (
        <ol className="space-y-5">
          {attempt.questions?.map((q, index) => (
            <li key={q.revisionId}>{questionContent(q, index)}</li>
          ))}
        </ol>
      )}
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
