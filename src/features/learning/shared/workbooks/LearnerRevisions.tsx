"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/Stack";
import { useWorkbooks } from "./WorkbookContext";
import { REVISION_ACTIONS as A, REVISION_STATES as S } from "@/entities/learning/revisions/revision.types";
import type { LearnerRevisionView } from "@/entities/learning/revisions/revision.views";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import { WORKBOOK_ROUTES } from "@/shared/constants/routes/workbook.routes";
import { useWorkspaceNavigation } from "../WorkspaceNavigationContext";
export function LearnerRevisions() {
  const t = useTranslations("workbooks"),
    api = useWorkbooks();
  return (
    <section className="min-w-0 space-y-5">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold">{t("feedbackTitle")}</h1>
        <p className="text-sm text-fg-muted">{t("feedbackNote")}</p>
        <p className="text-xs text-fg-muted">{t("effectivePolicy")}</p>
        <Button label={t("title")} variant="secondary" href={WORKBOOK_ROUTES.learning} />
      </header>
      {api.revisionError ? (
        <EmptyState title={t("unavailable")} />
      ) : !api.revisionsReady ? (
        <Skeleton className="h-48 w-full rounded-control" />
      ) : !api.revisions.length ? (
        <EmptyState title={t("noFeedback")} />
      ) : (
        <ol className="space-y-5">
          {api.revisions.map((view) => (
            <li key={view.id} className="min-w-0 space-y-3 rounded-control border border-border p-4">
              <RevisionResponse key={`${view.id}:${view.revision}`} view={view} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
function RevisionResponse({ view }: { view: LearnerRevisionView }) {
  const api = useWorkbooks(),
    t = useTranslations("workbooks"),
    navigation = useWorkspaceNavigation(),
    area = CONTENT_AREAS.LEARNING;
  const [response, setResponse] = useState(view.response),
    [changeNote, setChangeNote] = useState(view.changeNote),
    [addressed, setAddressed] = useState(view.addressedTaskIds),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<string | null>(null);
  function dirty() {
    navigation?.markDirty(WORKBOOK_ROUTES.revisions, true);
  }
  const expired = Boolean(view.deadline && Date.parse(api.now()) >= Date.parse(view.deadline));
  async function save(submit: boolean) {
    setBusy(true);
    setError(null);
    const result = await api.revise(
      {
        kind: submit ? A.SUBMIT : A.SAVE,
        submissionId: view.id,
        expectedRevision: view.revision,
        response,
        changeNote,
        addressedTaskIds: addressed,
      },
      api.generation(area),
      area,
    );
    setBusy(false);
    if (!result.ok) setError(t(`errors.${result.error}`));
    else navigation?.markDirty(WORKBOOK_ROUTES.revisions, false);
  }
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">
        {view.title} · {t("version", { number: view.number })}
      </h2>
      <p className="text-xs text-fg-muted">{t(view.state)}</p>
      {view.deadline ? <p className="text-sm">{t("deadlineValue", { date: view.deadline })}</p> : null}
      {view.state === S.DRAFT ? (
        <>
          <TextArea
            label={t("response")}
            value={response}
            isDisabled={busy || expired}
            onChange={(v) => {
              setResponse(v);
              dirty();
            }}
            rows={8}
          />
          {view.tasks.map((task) => (
            <CheckboxInput
              key={task.id}
              label={`${t("addressed")}: ${task.text}`}
              value={addressed.includes(task.id)}
              isDisabled={busy || expired}
              onChange={(checked) => {
                setAddressed(checked ? [...addressed, task.id] : addressed.filter((id) => id !== task.id));
                dirty();
              }}
            />
          ))}
          <TextArea
            label={t("changeNote")}
            value={changeNote}
            isDisabled={busy || expired}
            onChange={(v) => {
              setChangeNote(v);
              dirty();
            }}
          />
          <HStack className="flex flex-wrap gap-2">
            <Button
              label={t("save")}
              variant="secondary"
              isDisabled={busy || expired}
              onClick={() => {
                void save(false);
              }}
            />
            <Button
              label={t("submitRevision")}
              isDisabled={busy || expired}
              onClick={() => {
                void save(true);
              }}
            />
          </HStack>
          {expired ? <p className="text-danger">{t("errors.revisionDeadline")}</p> : null}
        </>
      ) : (
        <blockquote className="whitespace-pre-wrap">{view.response}</blockquote>
      )}
      {view.comparison ? (
        <details>
          <summary className="cursor-pointer font-medium">{t("compare")}</summary>
          <p className="mt-3 whitespace-pre-wrap">
            {view.comparison.prefix}
            <del className="bg-danger-subtle">{view.comparison.removed}</del>
            <ins className="bg-success-subtle">{view.comparison.added}</ins>
            {view.comparison.suffix}
          </p>
          <p className="mt-3 text-sm whitespace-pre-wrap">{view.changeNote}</p>
        </details>
      ) : null}
      {view.feedback ? (
        <section className="space-y-3 border-t border-border pt-3">
          <h3 className="font-semibold">{t("feedback")}</h3>
          <p className="whitespace-pre-wrap">{view.feedback.feedback}</p>
          <dl className="space-y-2">
            {view.feedback.rubric?.criteria.map((c) => (
              <section key={c.id}>
                <dt>{c.label}</dt>
                <dd>
                  {view.feedback?.scores[c.id]} / {c.max}
                </dd>
              </section>
            ))}
          </dl>
          <ul className="list-inside list-disc">
            {view.feedback.tasks.map((task) => (
              <li key={task.id}>{task.text}</li>
            ))}
          </ul>
          {view.feedback.requests.map((request) => (
            <section key={request.id} className="space-y-2">
              <p>{request.reason}</p>
              <p>{t("deadlineValue", { date: request.deadline })}</p>
              <Button
                label={t("startRevision")}
                isDisabled={
                  busy || Date.parse(api.now()) >= Date.parse(request.deadline) || Boolean(request.childId)
                }
                onClick={async () => {
                  setBusy(true);
                  const result = await api.revise(
                    {
                      kind: A.START,
                      submissionId: view.id,
                      expectedRevision: view.revision,
                      requestId: request.id,
                    },
                    api.generation(area),
                    area,
                  );
                  setBusy(false);
                  if (!result.ok) setError(t(`errors.${result.error}`));
                }}
              />
            </section>
          ))}
        </section>
      ) : (
        <p className="text-sm text-fg-muted">{t("withheld")}</p>
      )}
      {view.taskEvents.map((e, i) => (
        <p key={i} className="text-sm text-fg-muted">
          {t(e.state === "addressed" ? "addressed" : e.state)}: {e.note}
        </p>
      ))}
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}
