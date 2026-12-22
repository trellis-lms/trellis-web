"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime, formatTimeAgo } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { SESSION_PANELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { ArrowLeft, ChevronRight, Clapperboard, FileText } from "@/ui/icons/lucide";
import {
  LEARNER_STATES as S,
  LEARNER_ACTIONS as A,
} from "@/entities/instructor/learners/learnerManagement.constants";
import { findClassStudent } from "@/entities/instructor/learners/learnerManagement.selectors";
import { INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import type { LearnerAction } from "@/entities/instructor/learners/learnerManagement.types";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { tileTone } from "@/features/learning/shared/tileTone";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { ROSTER_BADGES } from "../videoLessons/detail/videoLessonDetail.constants";
import { PARTICIPATION_BADGES, learnerRecord } from "./learnerRecord.utils";
import { TrailName } from "@/shared/navigation/TrailName";

const ActionDialog = dynamic(() =>
  import("./LearnerActionDialog").then((module) => module.LearnerActionDialog),
);

// Below sm the figures share one indented line under the title; from sm they become grid columns.
const FIGURES_CLASS = "flex flex-wrap items-center gap-x-3 gap-y-1 pl-7 sm:contents";
const ROW_CLASS =
  "grid min-w-0 gap-2 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[minmax(0,1fr)_13rem_7rem_12rem] sm:items-center sm:gap-4";

/** One student as the teacher follows them: every round and video lesson they were given, across classes. */
export function InstructorLearnerDetail({ learnerId }: { learnerId: string }) {
  const t = useTranslations("instructor.management"),
    tRoot = useTranslations("instructor"),
    tSessions = useTranslations("instructor.sessions"),
    tVideo = useTranslations("videoLessons"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview();
  const [action, setAction] = useState<LearnerAction | null>(null);
  const row = findClassStudent(preview.model, preview.persona, learnerId);
  const back = (
    <span className="self-start">
      <Button
        size="sm"
        variant="ghost"
        icon={<Icon icon={ArrowLeft} size="sm" />}
        label={t("title")}
        href={STUDIO_ROUTES.studioLearners}
      />
    </span>
  );
  if (!row)
    return (
      <div className="flex min-w-0 flex-col gap-6">
        {back}
        <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />
      </div>
    );
  const record = learnerRecord(preview.model, row.id, preview.classNow);
  const average = record.share === null ? null : record.share * GRADE_SCALE;
  const actions = row.state === S.ACTIVE ? [A.SUSPEND] : [A.RESTORE];
  const stats = [
    { key: "rounds", value: String(record.rounds.length), tone: "", hasNote: false },
    {
      key: "handedIn",
      value: t("ofTotal", { done: record.handedIn, total: record.rounds.length }),
      tone: "",
      hasNote: false,
    },
    {
      key: "average",
      value: average === null ? "—" : t("grade", { value: average }),
      tone: average === null ? "" : scoreTone(average, GRADE_SCALE),
      // The student sees published results only, so the two figures differ until results are released.
      hasNote: true,
    },
    {
      key: "videos",
      value: t("ofTotal", { done: record.videosDone, total: record.videos.length }),
      tone: "",
      hasNote: false,
    },
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}

      <header className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <Avatar name={row.name} size="lg" />
          <div className="min-w-0 space-y-2">
            <TrailName name={row.name} />
            <h1 className="text-2xl font-semibold break-words">{row.name}</h1>
            <p className="text-sm break-words text-fg-muted">{row.email}</p>
            <div className="flex flex-wrap gap-2">
              <Badge
                variant={row.state === S.ACTIVE ? "success" : "warning"}
                label={t(`states.${row.state}`)}
              />
              {record.toGrade ? (
                <Badge variant="warning" label={t("toGrade", { count: record.toGrade })} />
              ) : null}
            </div>
            <p className="text-xs text-fg-muted">
              {record.lastActivity
                ? t("lastActivity", {
                    time: formatTimeAgo(record.lastActivity, locale, new Date(preview.classNow)),
                  })
                : t("noActivity")}
            </p>
          </div>
        </div>
        {instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.LEARNER_MANAGE) ? (
          <div className="flex flex-wrap gap-2 md:justify-end">
            {actions.map((kind) => (
              <Button
                key={kind}
                variant="secondary"
                label={t(`actions.${kind}`)}
                onClick={() => setAction(kind)}
              />
            ))}
          </div>
        ) : null}
      </header>

      {row.state !== S.ACTIVE && row.reason ? (
        <section className="min-w-0 rounded-card border border-border bg-warning-subtle p-4">
          <h2 className="text-sm font-semibold">{t("latestReason")}</h2>
          <p className="mt-1 text-sm whitespace-pre-wrap">{row.reason}</p>
        </section>
      ) : null}

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.key} className="rounded-card border border-border bg-surface p-4">
            <dt className="text-xs text-fg-muted">{t(`stats.${stat.key}`)}</dt>
            <dd className={`mt-1 text-2xl font-semibold ${stat.tone}`}>{stat.value}</dd>
            {stat.hasNote ? (
              <dd className="mt-1 text-xs text-fg-muted">{t(`statNotes.${stat.key}`)}</dd>
            ) : null}
          </div>
        ))}
      </dl>

      <section className="min-w-0 space-y-3">
        <h2 className="text-lg font-semibold">{t("classesTitle")}</h2>
        <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
          {row.classes.map((group) => (
            <li key={group.id}>
              <Link
                href={STUDIO_ROUTES.studioCohort(group.id)}
                className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-3 transition-colors duration-fast hover:bg-surface-hover"
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-control text-sm font-semibold ${tileTone(group.id)}`}
                >
                  {group.name.slice(0, 2).toLocaleUpperCase()}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{group.name}</span>
                <Icon icon={ChevronRight} size="sm" color="secondary" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="min-w-0 space-y-3">
        <h2 className="text-lg font-semibold">{t("roundsTitle")}</h2>
        {record.rounds.length ? (
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {record.rounds.map((round) => {
              const due = round.session.settings.dueAt || round.session.settings.closesAt;
              return (
                <li key={round.session.id}>
                  <Link
                    href={STUDIO_ROUTES.studioSession(round.session.id, SESSION_PANELS.RESULTS)}
                    className={ROW_CLASS}
                  >
                    <span className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 shrink-0">
                        <Icon icon={FileText} size="sm" color="secondary" />
                      </span>
                      <span className="min-w-0 space-y-1">
                        <span className="block font-semibold break-words">{round.session.settings.name}</span>
                        <span className="block text-xs break-words text-fg-muted">
                          {[round.className, round.examTitle].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </span>
                    <span className={FIGURES_CLASS}>
                      <span className="text-xs text-fg-muted">
                        {round.submittedAt
                          ? t("handedInAt", { date: formatDateTime(round.submittedAt, locale) })
                          : due
                            ? t("dueAt", { date: formatDateTime(due, locale) })
                            : null}
                      </span>
                      <span className="text-sm font-semibold">
                        {round.score !== null ? (
                          <span className={scoreTone(round.score, round.maximum)}>
                            {t("score", { score: round.score, maximum: round.maximum })}
                          </span>
                        ) : (
                          <span className="hidden font-normal text-fg-muted sm:inline">—</span>
                        )}
                      </span>
                      <span className="ml-auto flex flex-wrap items-center justify-end gap-2 sm:ml-0">
                        {round.isLate ? <Badge variant="warning" label={tSessions("hub.late")} /> : null}
                        <Badge
                          variant={PARTICIPATION_BADGES[round.status]}
                          label={tSessions(`participation.${round.status}`)}
                        />
                        <Icon icon={ChevronRight} size="sm" color="secondary" />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title={t("noRounds")} description={t("noRoundsNote")} />
        )}
      </section>

      <section className="min-w-0 space-y-3">
        <h2 className="text-lg font-semibold">{t("videosTitle")}</h2>
        {record.videos.length ? (
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {record.videos.map((video) => (
              <li key={video.assignment.id}>
                <Link href={STUDIO_ROUTES.studioVideoLesson(video.lesson.id)} className={ROW_CLASS}>
                  <span className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 shrink-0">
                      <Icon icon={Clapperboard} size="sm" color="secondary" />
                    </span>
                    <span className="min-w-0 space-y-1">
                      <span className="block font-semibold break-words">{video.lesson.title}</span>
                      <span className="block text-xs break-words text-fg-muted">
                        {video.classNames.join(", ")} ·{" "}
                        {t("dueAt", { date: formatDateTime(video.assignment.dueAt, locale) })}
                      </span>
                    </span>
                  </span>
                  <span className={FIGURES_CLASS}>
                    <span className="text-xs text-fg-muted">
                      {tVideo("detail.steps", {
                        done: video.stepsDone,
                        total: video.assignment.steps.length,
                      })}
                    </span>
                    <span className="text-xs text-fg-muted">
                      {video.dictation === undefined
                        ? tVideo("detail.noDictation")
                        : tVideo("detail.dictationLine", { score: Math.round(video.dictation) })}
                    </span>
                    <span className="ml-auto flex items-center gap-2 sm:ml-0 sm:justify-end">
                      <Badge
                        variant={ROSTER_BADGES[video.status]}
                        label={tVideo(`rosterStatus.${video.status}`)}
                      />
                      <Icon icon={ChevronRight} size="sm" color="secondary" />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={t("noVideos")} description={t("noVideosNote")} />
        )}
      </section>

      {action ? <ActionDialog kind={action} row={row} onClose={() => setAction(null)} /> : null}
    </div>
  );
}
