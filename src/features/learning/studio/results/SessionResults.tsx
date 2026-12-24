"use client";
import { TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { useState } from "react";
import { ParticipantViaBadge } from "../participants/ParticipantViaBadge";
import { ParticipantContact } from "../participants/ParticipantContact";
import { AttemptFlags } from "./AttemptFlags";
import { ReleaseStateBadge } from "./ReleaseStateBadge";
import { attemptIntegrity } from "@/entities/learning/assessment/attemptIntegrity.selectors";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "@/entities/learning/assessment/assessmentDefinition.constants";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import {
  SESSION_CHANNELS,
  SESSION_ACTIONS as A,
  SESSION_STATES as S,
  SESSION_PANELS,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  sessionParticipantProfile,
  paperToOpen,
  participantResult,
  releasedParticipantView,
  participantReleasedAt,
  sessionMaximum,
  canManageSession,
  allowedDisclosures,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import type {
  AssessmentSession,
  SessionCommand,
} from "@/entities/instructor/sessions/assessmentSession.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { SessionCommandDialog } from "../sessions/SessionCommandDialog";
export function SessionResults({ session }: { session: AssessmentSession }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("instructor.sessions"),
    tRecord = useTranslations("instructor.attemptRecord"),
    tShell = useTranslations("shell"),
    preview = useInstructorPreview();
  const [selected, setSelected] = useState<string[]>([]),
    [needsReview, setNeedsReview] = useState(false),
    [command, setCommand] = useState<SessionCommand | null>(null);
  const manage = canManageSession(preview.persona),
    writable =
      manage && (session.state === S.OPEN || session.state === S.CLOSED || session.state === S.ARCHIVED),
    maximum = sessionMaximum(preview.model, session);
  const names = (ids: string[]) =>
    session.participants
      .filter((p) => ids.includes(p.learnerId))
      .map((p) => sessionParticipantProfile(preview.model, session, p)?.name ?? p.learnerId);
  const base = { sessionId: session.id, expectedRevision: session.revision, reason: "", confirmed: false };
  const keyText = (id: string, options: string[], accepted: string[]) => {
    const payload = resolveQuestionRevision(preview.model, id)?.revision.payload;
    return [...options.map((id) => payload?.options.find((o) => o.id === id)?.text ?? ""), ...accepted]
      .filter(Boolean)
      .join(" · ");
  };
  const attemptOf = (p: AssessmentSession["participants"][number]) =>
    participantResult(preview.model, session, p)?.attempt;
  const flagged = session.participants.filter((p) => {
    const attempt = attemptOf(p);
    return attempt && attemptIntegrity(attempt).needsReview;
  }).length;
  const shown = needsReview
    ? session.participants.filter((p) => {
        const attempt = attemptOf(p);
        return attempt && attemptIntegrity(attempt).needsReview;
      })
    : session.participants;
  return (
    <section className="min-w-0 space-y-5">
      <section className="space-y-3 rounded-card border border-border bg-surface p-4">
        <h2 className="font-semibold">{t("visibilitySettings")}</h2>
        <p className="text-xs leading-relaxed text-fg-muted">{t("releaseNote")}</p>
        <dl className="grid gap-3 sm:grid-cols-2">
          {SESSION_CHANNELS.map((channel) => (
            <section key={channel}>
              <dt className="text-xs text-fg-muted">{t(channel)}</dt>
              <dd className="text-sm">{t(session.settings.disclosure[channel])}</dd>
            </section>
          ))}
        </dl>
        {session.settings.hideIncorrectAnswers ? (
          <p className="text-xs text-fg-muted">{t("hideIncorrectNote")}</p>
        ) : null}
        <span className="flex flex-wrap gap-2">
          <Button
            label={t("editSettings")}
            size="sm"
            variant="secondary"
            href={STUDIO_ROUTES.studioSession(session.id, SESSION_PANELS.SETTINGS)}
          />
          {manage ? (
            <Button
              label={tShell("nav.gradebook")}
              size="sm"
              variant="secondary"
              href={STUDIO_ROUTES.studioGradebookOfRound(session.id)}
            />
          ) : null}
        </span>
      </section>
      <p className="rounded-control bg-info-subtle p-3 text-sm text-fg-muted">{t("correctionNote")}</p>
      {session.state === S.ARCHIVED ? (
        <p className="text-sm text-fg-muted">{t("archivedResultsNote")}</p>
      ) : null}
      {writable ? (
        <div id={TOUR_TARGETS.GRADE} className="flex flex-wrap items-center gap-2">
          <p className="text-sm">{t("selection", { count: selected.length })}</p>
          <Button
            variant="primary"
            size="sm"
            label={t(`actions.${A.RELEASE}`)}
            isDisabled={!selected.length}
            onClick={() =>
              setCommand({
                ...base,
                kind: A.RELEASE,
                learnerIds: selected,
                signatures: Object.fromEntries(
                  session.participants
                    .filter((p) => selected.includes(p.learnerId))
                    .map((p) => [p.learnerId, participantResult(preview.model, session, p)?.signature ?? ""]),
                ),
              })
            }
          />
          <Button
            size="sm"
            variant="secondary"
            label={t(`actions.${A.INVALIDATE}`)}
            isDisabled={!selected.length}
            onClick={() => setCommand({ ...base, kind: A.INVALIDATE, learnerIds: selected })}
          />
        </div>
      ) : null}
      <CheckboxInput
        size="sm"
        label={tRecord("filter", { count: flagged })}
        value={needsReview}
        onChange={setNeedsReview}
      />
      <ul className="divide-y divide-border rounded-card border border-border bg-surface px-4">
        {shown.map((p) => {
          const learner = sessionParticipantProfile(preview.model, session, p),
            result = participantResult(preview.model, session, p),
            // The score shown is the one that counts; releasing still acts on the latest attempt.
            paper = paperToOpen(preview.model, session, p),
            released = manage
              ? releasedParticipantView(preview.model, preview.persona, session, p, preview.userId)
              : null,
            flags = allowedDisclosures(preview.model, session, p);
          return (
            <li key={p.learnerId} className="min-w-0 space-y-3 py-4">
              <div className="flex min-w-0 flex-wrap justify-between gap-3">
                <div className="min-w-0 flex-1 basis-48">
                  {writable ? (
                    <CheckboxInput
                      size="sm"
                      label={learner?.name ?? p.alias}
                      value={selected.includes(p.learnerId)}
                      onChange={(v) =>
                        setSelected(
                          v
                            ? [...new Set([...selected, p.learnerId])]
                            : selected.filter((id) => id !== p.learnerId),
                        )
                      }
                    />
                  ) : (
                    <h2 className="font-semibold break-words">{learner?.name}</h2>
                  )}
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-fg-muted">
                    <ParticipantViaBadge via={p.via} />
                    <ParticipantContact participant={p} attempt={result?.attempt} />
                    {!p.via && paper?.attempt.submittedAt ? (
                      <span>
                        {t("handedInAt", { time: formatDateTime(paper.attempt.submittedAt, locale) })}
                      </span>
                    ) : null}
                    <AttemptFlags attempt={result?.attempt} />
                    {result ? (
                      <ReleaseStateBadge releasedAt={participantReleasedAt(preview.model, session, p)} />
                    ) : null}
                    {paper
                      ? paper.pending
                        ? t("pending")
                        : manage
                          ? t("scoreValue", { score: paper.score, maximum })
                          : t("withheld")
                      : t("noScore")}
                  </p>
                  {p.invalidated ? (
                    <p className="mt-1 text-sm text-danger">{t("participation.invalidated")}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {paper ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      label={t("openPaper")}
                      href={
                        session.source.kind === SOURCE.STANDALONE
                          ? STUDIO_ROUTES.studioSessionPaper(session.id, paper.attempt.id)
                          : STUDIO_ROUTES.studioAttemptReview(paper.attempt.id)
                      }
                    />
                  ) : null}
                </div>
              </div>
              {manage ? (
                <details className="rounded-control bg-canvas p-3">
                  <summary className="cursor-pointer text-sm font-medium">{t("learnerPreview")}</summary>
                  <p className="mt-2 text-xs text-fg-muted">
                    {SESSION_CHANNELS.filter((c) => flags[c])
                      .map((c) => t(c))
                      .join(" · ") || t("withheld")}
                  </p>
                  {released ? (
                    <div className="mt-3 space-y-3 text-sm">
                      {released.score !== undefined ? (
                        <p>{t("scoreValue", { score: released.score, maximum })}</p>
                      ) : null}
                      {released.responses ? (
                        <section>
                          <h3 className="font-semibold">{t("responses")}</h3>
                          <ol className="list-inside list-decimal">
                            {released.responses.map((r, i) => (
                              <li key={i} className="break-words whitespace-pre-wrap">
                                {r.text || r.structuredText || keyText(r.revisionId, r.options, [])}
                              </li>
                            ))}
                          </ol>
                        </section>
                      ) : null}
                      {released.answers?.length ? (
                        <section>
                          <h3 className="font-semibold">{t("answers")}</h3>
                          <ol className="list-inside list-decimal">
                            {released.answers.map((a, i) => (
                              <li
                                key={a.revisionId}
                                value={
                                  (result?.attempt.answers.findIndex(
                                    (answer) => answer.revisionId === a.revisionId,
                                  ) ?? i) + 1
                                }
                                className="break-words"
                              >
                                {a.structuredText ||
                                  keyText(a.revisionId, a.options, a.accepted) ||
                                  t("manualAnswer")}
                              </li>
                            ))}
                          </ol>
                        </section>
                      ) : null}
                      {released.explanations?.length ? (
                        <section>
                          <h3 className="font-semibold">{t("explanations")}</h3>
                          <ol className="list-inside list-decimal">
                            {released.explanations.map((e, i) => (
                              <li
                                key={e.revisionId}
                                value={
                                  (result?.attempt.answers.findIndex(
                                    (answer) => answer.revisionId === e.revisionId,
                                  ) ?? i) + 1
                                }
                                className="break-words"
                              >
                                {e.text}
                              </li>
                            ))}
                          </ol>
                        </section>
                      ) : null}
                      {session.settings.hideIncorrectAnswers && released.answers?.length === 0 ? (
                        <p className="text-xs text-fg-muted">{t("hideIncorrectNote")}</p>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-fg-muted">{t("withheld")}</p>
                  )}
                </details>
              ) : null}
            </li>
          );
        })}
      </ul>
      {command ? (
        <SessionCommandDialog
          command={command}
          affected={
            "learnerIds" in command
              ? names(command.learnerIds)
              : names(session.participants.map((p) => p.learnerId))
          }
          onClose={() => setCommand(null)}
          onSuccess={() => {
            setSelected([]);
          }}
        />
      ) : null}
    </section>
  );
}
