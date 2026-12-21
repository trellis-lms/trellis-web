"use client";
import { SESSION_SORT as SORT } from "@/entities/instructor/sessions/assessmentSession.constants";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Avatar } from "@astryxdesign/core/Avatar";
import {
  SESSION_ACTIONS as A,
  SESSION_STATES as S,
  PARTICIPATION,
  SESSION_FILTER_ALL as ALL,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  sessionParticipantProfile,
  participationStatus,
  participantAttempt,
  manualSessionSubmission,
  canManageSession,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import { canReadReviewAttempt } from "@/entities/instructor/assessmentReview/assessmentReview.preview";
import type {
  AssessmentSession,
  SessionCommand,
} from "@/entities/instructor/sessions/assessmentSession.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { ParticipantViaBadge } from "./ParticipantViaBadge";
import { ParticipantContact } from "./ParticipantContact";
import { AttemptFlags } from "../results/AttemptFlags";
import { isFinishedLate } from "@/entities/learning/assessment/lateness.utils";
import { attemptIntegrity } from "@/entities/learning/assessment/attemptIntegrity.selectors";
import { SessionCommandDialog } from "../sessions/SessionCommandDialog";
export function SessionParticipants({ session }: { session: AssessmentSession }) {
  const t = useTranslations("instructor.sessions"),
    tRecord = useTranslations("instructor.attemptRecord"),
    preview = useInstructorPreview();
  const [search, setSearch] = useState(""),
    [status, setStatus] = useState(ALL),
    [group, setGroup] = useState(ALL),
    [needsReview, setNeedsReview] = useState(false),
    [descending, setDescending] = useState(false),
    [selected, setSelected] = useState<string[]>([]),
    [command, setCommand] = useState<SessionCommand | null>(null),
    [alias, setAlias] = useState(""),
    [aliasTarget, setAliasTarget] = useState<string | null>(null);
  const rows = session.participants.flatMap((p) => {
    const learner = sessionParticipantProfile(preview.model, session, p);
    return learner
      ? [
          {
            participant: p,
            learner,
            status: participationStatus(preview.model, session, p),
            attempt: participantAttempt(preview.model, session, p),
          },
        ]
      : [];
  });
  const flagged = rows.filter((r) => r.attempt && attemptIntegrity(r.attempt).needsReview).length;
  const visible = rows
    .filter(
      (row) =>
        (status === ALL || row.status === status) &&
        (group === ALL || row.learner.cohortId === group) &&
        (!needsReview || (row.attempt != null && attemptIntegrity(row.attempt).needsReview)) &&
        `${row.learner.name} ${row.learner.email} ${row.participant.alias}`
          .toLocaleLowerCase()
          .includes(search.toLocaleLowerCase()),
    )
    .sort((a, b) => a.learner.name.localeCompare(b.learner.name) * (descending ? -1 : 1));
  const ids = selected.filter((id) => visible.some((r) => r.learner.id === id)),
    writable =
      canManageSession(preview.persona) && session.state !== S.ARCHIVED && session.state !== S.CANCELLED;
  const base = { sessionId: session.id, expectedRevision: session.revision, reason: "", confirmed: false };
  const affected =
    command && "learnerIds" in command
      ? rows.filter((r) => command.learnerIds.includes(r.learner.id)).map((r) => r.learner.name)
      : command && "learnerId" in command
        ? rows.filter((r) => command.learnerId === r.learner.id).map((r) => r.learner.name)
        : [];
  return (
    <section className="min-w-0 space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <TextInput label={t("search")} value={search} onChange={setSearch} />
        <Selector
          label={t("filter")}
          value={status}
          onChange={setStatus}
          options={[
            { value: ALL, label: t("any") },
            ...Object.values(PARTICIPATION).map((value) => ({ value, label: t(`participation.${value}`) })),
          ]}
        />
        <Selector
          label={t("group")}
          value={group}
          onChange={setGroup}
          options={[
            { value: ALL, label: t("anyGroup") },
            ...preview.model.teachingCohorts
              .filter((c) => rows.some((r) => r.learner.cohortId === c.id))
              .map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <Selector
          label={t("sort")}
          value={descending ? SORT.DESC : SORT.ASC}
          onChange={(v) => setDescending(v === SORT.DESC)}
          options={[
            { value: SORT.ASC, label: t(SORT.ASC) },
            { value: SORT.DESC, label: t(SORT.DESC) },
          ]}
        />
      </div>
      <CheckboxInput
        size="sm"
        label={tRecord("filter", { count: flagged })}
        value={needsReview}
        onChange={setNeedsReview}
      />
      {writable ? (
        <div className="flex flex-wrap items-center gap-3">
          <CheckboxInput
            size="sm"
            label={t("selectVisible", { count: visible.length })}
            value={!ids.length ? false : ids.length === visible.length ? true : "indeterminate"}
            onChange={(value) => setSelected(value ? visible.map((r) => r.learner.id) : [])}
          />
          <p className="text-xs text-fg-muted">{t("selection", { count: ids.length })}</p>
          <Button size="sm" variant="ghost" label={t("resetSelection")} onClick={() => setSelected([])} />
          {[A.RESTRICT, A.RESTORE].map((kind) => (
            <Button
              key={kind}
              size="sm"
              variant="secondary"
              label={t(`actions.${kind}`)}
              isDisabled={!ids.length}
              onClick={() => setCommand({ ...base, kind, learnerIds: ids })}
            />
          ))}
        </div>
      ) : null}
      <ul className="divide-y divide-border rounded-card border border-border bg-surface px-4">
        {visible.map(({ learner, participant: p, status: state, attempt }) => {
          const subs = manualSessionSubmission(preview.model, preview.persona, session, p, preview.userId);
          return (
            <li key={learner.id} className="flex min-w-0 flex-wrap items-start gap-3 py-4">
              <Avatar name={learner.name} size="md" />
              <div className="min-w-0 flex-1 basis-48">
                {writable ? (
                  <CheckboxInput
                    size="sm"
                    label={learner.name}
                    value={ids.includes(learner.id)}
                    onChange={(value) =>
                      setSelected(
                        value ? [...new Set([...ids, learner.id])] : ids.filter((id) => id !== learner.id),
                      )
                    }
                  />
                ) : (
                  <h2 className="text-sm font-semibold break-words">{learner.name}</h2>
                )}
                <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-fg-brand">
                  {t(`participation.${state}`)}
                  <ParticipantViaBadge via={p.via} />
                  <ParticipantContact participant={p} attempt={attempt} />
                  {isFinishedLate(attempt?.submittedAt, session.settings.dueAt) ? (
                    <Badge variant="warning" label={t("hub.late")} />
                  ) : null}
                  <AttemptFlags attempt={attempt} />
                </p>
                {!p.via ? (
                  <p className="mt-1 text-xs text-fg-muted">
                    {preview.model.teachingCohorts.find((c) => c.id === learner.cohortId)?.name}
                  </p>
                ) : null}
                {p.alias ? (
                  <p className="mt-1 text-xs break-words">
                    {t("alias")} · {p.alias}
                  </p>
                ) : null}
                {p.aliasHistory.length ? (
                  <details className="mt-2 text-xs text-fg-muted">
                    <summary>{t("alias")}</summary>
                    <ol>
                      {p.aliasHistory.map((a, i) => (
                        <li key={i}>
                          {a.before} → {a.after} · {a.reason}
                        </li>
                      ))}
                    </ol>
                  </details>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {attempt && canReadReviewAttempt(preview.model, preview.persona, attempt) ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t("results")}
                    href={STUDIO_ROUTES.studioAttemptReview(attempt.id)}
                  />
                ) : null}
                {subs.map((sub) => (
                  <Button
                    key={sub.id}
                    size="sm"
                    variant="secondary"
                    label={t(canManageSession(preview.persona) ? "grade" : "reviewSubmission")}
                    href={STUDIO_ROUTES.studioSubmission(sub.id)}
                  />
                ))}
                {writable ? (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      label={t(`actions.${p.restricted ? A.RESTORE : A.RESTRICT}`)}
                      onClick={() =>
                        setCommand({
                          ...base,
                          kind: p.restricted ? A.RESTORE : A.RESTRICT,
                          learnerIds: [learner.id],
                        })
                      }
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      label={t("alias")}
                      onClick={() => {
                        setAlias(p.alias);
                        setAliasTarget(learner.id);
                      }}
                    />
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {!visible.length ? <EmptyState title={t("empty")} /> : null}
      {aliasTarget ? (
        <section className="space-y-3 rounded-card border border-border bg-surface p-4">
          <TextInput label={t("alias")} value={alias} onChange={setAlias} />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              label={t("save")}
              isDisabled={!alias.trim()}
              onClick={() => {
                setCommand({ ...base, kind: A.ALIAS, learnerId: aliasTarget, alias });
                setAliasTarget(null);
              }}
            />
            <Button size="sm" variant="ghost" label={t("cancel")} onClick={() => setAliasTarget(null)} />
          </div>
        </section>
      ) : null}
      {command ? (
        <SessionCommandDialog
          key={JSON.stringify(command)}
          command={command}
          affected={affected}
          onClose={() => setCommand(null)}
          onSuccess={() => setSelected([])}
        />
      ) : null}
    </section>
  );
}
