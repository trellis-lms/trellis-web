"use client";
import { TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime, formatTimeAgo } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { Archive, RotateCcw, ArrowLeft, PenLine, Send, UserPlus } from "@/ui/icons/lucide";
import {
  CLASS_INVITATION_STATES as I,
  PERSONAL_CLASS_ACTIONS as A,
} from "@/entities/instructor/groups/teachingGroups.constants";
import { classArchiveBlockers } from "@/entities/instructor/groups/classArchive.selectors";
import { formatInviteCode } from "@/entities/instructor/groups/inviteCode.utils";
import type { PersonalClassCommand, TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { RoundRow } from "../../assessments/catalog/RoundRow";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { tileTone } from "@/features/learning/shared/tileTone";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import { classInsights } from "./classInsights.utils";
import { SampleClassPosts } from "../posts/SampleClassPosts";
import { SampleClassChallenges } from "../../liveChallenge/SampleClassChallenges";
import { ClassVideoLessons } from "../../videoLessons/ClassVideoLessons";
import { TrailName } from "@/shared/navigation/TrailName";

const PERCENT = 100;

/** The actions that ask before they happen: what each is called and what it says. */
const CONFIRM_DIALOGS = {
  [A.ARCHIVE]: { title: "archive", body: "archiveConfirm" },
  [A.RESTORE]: { title: "restore", body: "restoreConfirm" },
  [A.REMOVE_MEMBER]: { title: "remove", body: "removeConfirm" },
} as const;

/** One class: who is in it, how each student is doing, what it was given, and how to bring people in. */
export function ClassDetailView({ group, onEdit }: { group: TeachingCohort; onEdit: () => void }) {
  const t = useTranslations("teaching.classes"),
    tStatNotes = useTranslations("instructor.management.statNotes"),
    tErrors = useTranslations("instructor.errors"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview();
  const [error, setError] = useState<InstructorError | null>(null),
    [confirm, setConfirm] = useState<PersonalClassCommand | null>(null),
    [copied, setCopied] = useState<string | null>(null);
  const { personal } = group;
  const insights = classInsights(preview.model, group, preview.classNow);
  const fields = { cohortId: group.id, expectedRevision: group.revision };
  const average = insights.share === null ? null : insights.share * GRADE_SCALE;
  // Read only while the archive dialog is up.
  const blockers =
    confirm?.kind === A.ARCHIVE ? classArchiveBlockers(preview.model, group.id, preview.classNow) : null;
  const dialog = confirm ? CONFIRM_DIALOGS[confirm.kind as keyof typeof CONFIRM_DIALOGS] : null;
  function run(command: PersonalClassCommand) {
    const result = preview.applyPersonalClass(command, preview.generation);
    if (result.ok) {
      setError(null);
      setConfirm(null);
    } else setError(result.error);
  }
  const percent = (share: number | null) =>
    share === null ? "—" : t("percent", { value: Math.round(share * PERCENT) });
  const stats = [
    { key: "students", value: String(group.members.length) },
    { key: "rounds", value: String(insights.rounds.length) },
    { key: "submissionRate", value: percent(insights.submissionRate) },
    { key: "videoRate", value: percent(insights.videoRate) },
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <span className="self-start">
        <Button
          size="sm"
          variant="ghost"
          icon={<Icon icon={ArrowLeft} size="sm" />}
          label={t("title")}
          href={STUDIO_ROUTES.studioCohorts}
        />
      </span>

      <header className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span
            className={`flex size-14 shrink-0 items-center justify-center rounded-card text-lg font-semibold ${tileTone(group.id)}`}
          >
            {group.name.slice(0, 2).toLocaleUpperCase()}
          </span>
          <div className="min-w-0 space-y-2">
            <TrailName name={group.name} />
            <h1 className="text-2xl font-semibold break-words">{group.name}</h1>
            {personal.description ? <p className="text-sm text-fg-muted">{personal.description}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Badge
                variant={personal.archived ? "warning" : "success"}
                label={t(personal.archived ? "archived" : "active")}
              />
              {insights.live ? (
                <Badge variant="info" label={t("liveRounds", { count: insights.live })} />
              ) : null}
            </div>
            <p className="text-xs text-fg-muted">
              {t("teacher", { name: group.instructorName })}
              {insights.lastActivity
                ? ` · ${t("lastActivity", { time: formatTimeAgo(insights.lastActivity, locale, new Date(preview.classNow)) })}`
                : ""}
            </p>
          </div>
        </div>
        {!personal.archived ? (
          <div className="flex flex-wrap gap-2 md:justify-end">
            <Button
              variant="secondary"
              icon={<Icon icon={PenLine} size="sm" />}
              label={t("edit")}
              onClick={onEdit}
            />
            <Button
              variant="secondary"
              icon={<Icon icon={UserPlus} size="sm" />}
              label={t("invite")}
              onClick={() => run({ kind: A.INVITE, ...fields })}
            />
            <Button
              variant="primary"
              icon={<Icon icon={Send} size="sm" />}
              label={t("assignExam")}
              href={STUDIO_ROUTES.studioAssessmentsForClass(group.id)}
            />
          </div>
        ) : null}
      </header>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {tErrors(error)}
        </p>
      ) : null}

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((stat) => (
          <div key={stat.key} className="rounded-card border border-border bg-surface p-4">
            <dt className="text-xs text-fg-muted">{t(`stats.${stat.key}`)}</dt>
            <dd className="mt-1 text-2xl font-semibold">{stat.value}</dd>
          </div>
        ))}
        <div className="col-span-2 rounded-card border border-border bg-surface p-4 md:col-span-1">
          <dt className="text-xs text-fg-muted">{t("stats.average")}</dt>
          <dd
            className={`mt-1 text-2xl font-semibold ${average === null ? "text-fg-muted" : scoreTone(average, GRADE_SCALE)}`}
          >
            {average === null ? "—" : t("gradeValue", { score: average })}
          </dd>
          {average === null ? null : <dd className="mt-1 text-xs text-fg-muted">{tStatNotes("average")}</dd>}
        </div>
      </dl>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <SampleClassPosts group={group} />
          <SampleClassChallenges group={group} />
          <section className="min-w-0 space-y-3">
            <div className="flex items-end justify-between gap-3">
              <h2 className="text-lg font-semibold">{t("students", { count: group.members.length })}</h2>
              {insights.pending ? (
                <span className="text-xs text-warning">
                  {t("pendingPapers", { count: insights.pending })}
                </span>
              ) : null}
            </div>
            {group.members.length ? (
              <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                {insights.members.map((member) => {
                  const grade = member.share === null ? null : member.share * GRADE_SCALE;
                  return (
                    <li
                      key={member.id}
                      className="grid min-w-0 gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_10rem_5rem_auto] sm:items-center"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Avatar name={member.name} size="sm" />
                        <span className="min-w-0">
                          <Link
                            href={STUDIO_ROUTES.studioLearner(member.id)}
                            className="block truncate text-sm font-medium text-fg-brand hover:underline"
                          >
                            {member.name}
                          </Link>
                          <span className="block text-xs text-fg-muted">
                            {member.lastSubmittedAt
                              ? t("lastSubmitted", {
                                  time: formatTimeAgo(
                                    member.lastSubmittedAt,
                                    locale,
                                    new Date(preview.classNow),
                                  ),
                                })
                              : t("neverSubmitted")}
                          </span>
                        </span>
                      </span>
                      <span className="space-y-1">
                        <span className="block text-xs text-fg-muted">
                          {t("handedIn", { submitted: member.submitted, total: member.assigned })}
                        </span>
                        <ProgressBar
                          label={t("handedIn", { submitted: member.submitted, total: member.assigned })}
                          isLabelHidden
                          value={member.submitted}
                          max={Math.max(member.assigned, 1)}
                          variant={
                            member.assigned && member.submitted === member.assigned ? "success" : "accent"
                          }
                        />
                        {member.videosAssigned ? (
                          <span className="block text-xs text-fg-muted">
                            {t("videosFinished", { done: member.videosDone, total: member.videosAssigned })}
                          </span>
                        ) : null}
                      </span>
                      <span
                        className={`text-sm font-semibold ${grade === null ? "text-fg-muted" : scoreTone(grade, GRADE_SCALE)}`}
                      >
                        <span className="sr-only">{t("memberScore")}</span>
                        {grade === null ? "—" : t("gradeValue", { score: grade })}
                        {member.pending ? (
                          <span className="block text-xs font-normal text-warning">
                            {t("pendingPapers", { count: member.pending })}
                          </span>
                        ) : null}
                      </span>
                      <span className="justify-self-start sm:justify-self-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          label={t("remove")}
                          isDisabled={personal.archived}
                          onClick={() =>
                            setConfirm({ kind: A.REMOVE_MEMBER, ...fields, memberId: member.id })
                          }
                        />
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="rounded-card border border-dashed border-border p-5 text-sm text-fg-muted">
                {t("noMembers")}
              </p>
            )}
            {personal.formerMembers.length ? (
              <details className="text-sm">
                <summary className="cursor-pointer text-fg-muted">
                  {t("formerCount", { count: personal.formerMembers.length })}
                </summary>
                <ul className="mt-2 space-y-1 text-fg-muted">
                  {personal.formerMembers.map((member, index) => (
                    <li key={`${member.id}:${index}`}>
                      {t("formerRow", { name: member.name, date: formatDateTime(member.removedAt, locale) })}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </section>

          <section className="min-w-0 space-y-3">
            <h2 className="text-lg font-semibold">{t("roundsTitle")}</h2>
            {insights.rounds.length ? (
              <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                {[...insights.rounds].reverse().map((round) => (
                  <RoundRow
                    key={round.session.id}
                    round={round}
                    examTitle={
                      preview.model.standaloneAssessments
                        .find((exam) => exam.id === round.session.assessmentId)
                        ?.revisions.at(-1)?.title
                    }
                  />
                ))}
              </ul>
            ) : (
              <p className="rounded-card border border-dashed border-border p-5 text-sm text-fg-muted">
                {t("noRounds")}
              </p>
            )}
          </section>

          <ClassVideoLessons cohortId={group.id} />
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-4 lg:self-start">
          <section
            id={TOUR_TARGETS.INVITE}
            className="space-y-3 rounded-card border border-border bg-surface p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">{t("invitations")}</h2>
              <Badge variant="neutral" label={t("openInvites", { count: insights.openInvites })} />
            </div>
            <p className="text-xs text-fg-muted">{t("inviteNote")}</p>
            {personal.invitations.length ? (
              <ul className="space-y-2">
                {personal.invitations.map((invite) => {
                  const state =
                    invite.state === I.PENDING && invite.expiresAt <= preview.classNow
                      ? I.EXPIRED
                      : invite.state;
                  return (
                    <li key={invite.id} className="space-y-2 rounded-control bg-surface-sunken p-3">
                      <span className="flex items-center justify-between gap-2">
                        <code className="font-mono text-sm font-semibold break-all">
                          {formatInviteCode(invite.code)}
                        </code>
                        <Badge
                          variant={state === I.PENDING ? "success" : "neutral"}
                          label={t(`invitationStates.${state}`)}
                        />
                      </span>
                      <span className="block text-xs text-fg-muted">
                        {t("expires", { date: formatDateTime(invite.expiresAt, locale) })}
                      </span>
                      {state === I.PENDING ? (
                        <span className="flex flex-wrap gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            label={t(copied === invite.id ? "copied" : "copyCode")}
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(formatInviteCode(invite.code));
                                setCopied(invite.id);
                              } catch {
                                setCopied(null);
                              }
                            }}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            label={t("revoke")}
                            onClick={() => run({ kind: A.REVOKE_INVITE, ...fields, invitationId: invite.id })}
                          />
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-fg-subtle">{t("noInvitations")}</p>
            )}
          </section>

          {!personal.archived ? (
            <Button
              variant="ghost"
              size="sm"
              icon={<Icon icon={Archive} size="sm" />}
              label={t("archive")}
              onClick={() => setConfirm({ kind: A.ARCHIVE, ...fields })}
            />
          ) : (
            <div className="space-y-3 rounded-card border border-border bg-surface p-4">
              <p className="text-xs text-fg-muted">{t("archiveNote")}</p>
              <Button
                variant="secondary"
                size="sm"
                icon={<Icon icon={RotateCcw} size="sm" />}
                label={t("restore")}
                onClick={() => setConfirm({ kind: A.RESTORE, ...fields })}
              />
            </div>
          )}
        </aside>
      </div>

      <Dialog
        isOpen={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        purpose="required"
      >
        {dialog ? (
          <>
            <DialogHeader title={t(dialog.title)} />
            <div className="space-y-4 p-5">
              {blockers?.isBlocked ? (
                <>
                  <p className="text-sm text-fg-muted">{t("archiveBlocked")}</p>
                  <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-card border border-border">
                    {[
                      ...blockers.rounds.map((round) => ({
                        key: round.id,
                        kind: t("blockerRound"),
                        name: round.settings.name,
                        href: STUDIO_ROUTES.studioSession(round.id),
                      })),
                      ...blockers.videos.map(({ assignment, lesson }) => ({
                        key: assignment.id,
                        kind: t("blockerVideo", { date: formatDateTime(assignment.dueAt, locale) }),
                        name: lesson.title,
                        href: STUDIO_ROUTES.studioVideoLesson(lesson.id),
                      })),
                    ].map((item) => (
                      <li key={item.key}>
                        <Link href={item.href} className="block px-3 py-2 hover:bg-surface-hover">
                          <span className="block text-sm font-medium break-words text-fg-brand">
                            {item.name}
                          </span>
                          <span className="block text-xs text-fg-muted">{item.kind}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-sm text-fg-muted">{t(dialog.body)}</p>
              )}
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="secondary"
                  label={t(blockers?.isBlocked ? "close" : "cancel")}
                  onClick={() => setConfirm(null)}
                />
                {blockers?.isBlocked ? null : (
                  <Button
                    variant={confirm?.kind === A.RESTORE ? "primary" : "destructive"}
                    label={t(dialog.title)}
                    onClick={() => {
                      if (confirm) run(confirm);
                    }}
                  />
                )}
              </div>
            </div>
          </>
        ) : null}
      </Dialog>
    </div>
  );
}
