"use client";
import type { LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import {
  LESSON_STATUSES,
  lessonListItems,
  type LessonListItem,
} from "@/entities/instructor/videoLessons/videoLessons.list";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { tileTone } from "@/features/learning/shared/tileTone";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { Clapperboard, ClipboardCheck, Clock, PenLine, PlayCircle, Users } from "@/ui/icons/lucide";
import { RoundRow } from "../assessments/catalog/RoundRow";
import { isLiveRound, teacherExams, type RoundSummary } from "../assessments/catalog/examCatalog.utils";
import { classInsights } from "../groups/classes/classInsights.utils";
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { isTeacherGuideOpen, TeacherStartGuide } from "./TeacherStartGuide";

const ROUNDS_LIMIT = 5;
const LESSONS_LIMIT = 4;
const LIST_CLASS = "divide-y divide-border overflow-hidden rounded-card border border-border bg-surface";
const NOTE_CLASS = "rounded-card border border-border bg-surface p-5 text-sm text-fg-muted";

type Tile = { key: "live" | "pending" | "lessons" | "overdue"; icon: LucideIcon; tone: string; href: string };
const TILES: readonly Tile[] = [
  { key: "pending", icon: ClipboardCheck, tone: "bg-warning-subtle", href: STUDIO_ROUTES.studioExamRounds },
  { key: "live", icon: PlayCircle, tone: "bg-info-subtle", href: STUDIO_ROUTES.studioExamRounds },
  { key: "lessons", icon: Clapperboard, tone: "bg-tint-rose", href: STUDIO_ROUTES.studioVideoLessons },
  { key: "overdue", icon: Clock, tone: "bg-tint-amber", href: STUDIO_ROUTES.studioVideoLessons },
];

/** Papers to mark first, then rounds still running, then rounds whose results are ready to release. */
function urgency(round: RoundSummary): number {
  if (round.progress.pending) return 0;
  if (isLiveRound(round.session)) return 1;
  return round.progress.ready ? 2 : 3;
}

/** The teacher's home: what needs them now across exams, video lessons and classes, as the student's home does for them. */
export function TeachingHomePage() {
  const t = useTranslations("teaching.home"),
    user = useAuthenticatedUser(),
    preview = useOptionalInstructorPreview();
  if (!preview) return <EmptyState title={t("title")} description={t("emptyDescription")} />;

  const exams = teacherExams(preview.model, preview.userId);
  const rounds = exams.flatMap((exam) => exam.rounds.map((round) => ({ round, title: exam.latest.title })));
  const attention = rounds
    .filter(({ round }) => urgency(round) < 3)
    .toSorted((a, b) => urgency(a.round) - urgency(b.round));
  const lessons = lessonListItems(preview.model, preview.userId, preview.classNow)
    .filter((item) => item.status === LESSON_STATUSES.ACTIVE)
    .toSorted(
      (a, b) => b.overdue - a.overdue || (a.current?.dueAt ?? "").localeCompare(b.current?.dueAt ?? ""),
    );
  const classes = preview.model.teachingCohorts
    .filter((group) => canReadTeachingCohort(preview.persona, group) && !group.personal.archived)
    .map((group) => ({ group, insights: classInsights(preview.model, group, preview.classNow) }));
  const students = new Set(classes.flatMap(({ group }) => group.members.map((member) => member.id))).size;
  const values = {
    pending: rounds.reduce((sum, { round }) => sum + round.progress.pending, 0),
    live: rounds.filter(({ round }) => isLiveRound(round.session)).length,
    lessons: lessons.length,
    overdue: lessons.reduce((sum, item) => sum + item.overdue, 0),
  };
  const name = user?.displayName;
  const guideOpen = isTeacherGuideOpen(preview);
  // A brand-new teacher has only zeros to count, so the guide takes the tiles' place until something moves.
  const showTiles = !guideOpen || Object.values(values).some(Boolean);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-4">
        <span className="flex min-w-0 items-center gap-4">
          {name ? <Avatar name={name} size="lg" /> : null}
          <span className="min-w-0">
            {name ? <span className="block text-sm text-fg-brand">{t("greeting", { name })}</span> : null}
            <h1 className="text-2xl font-semibold">{t("title")}</h1>
            <span className="mt-1 block text-sm text-fg-muted">
              {t("meta", { classes: classes.length, students })}
            </span>
          </span>
        </span>
        <span className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            icon={<Icon icon={Users} size="sm" />}
            label={t("create.class")}
            href={STUDIO_ROUTES.studioNewCohort}
          />
          <Button
            variant="primary"
            icon={<Icon icon={PenLine} size="sm" />}
            label={t("create.test")}
            href={STUDIO_ROUTES.studioAssessmentFromText}
          />
        </span>
      </header>

      {guideOpen ? <TeacherStartGuide preview={preview} /> : null}

      {showTiles ? (
        <section aria-label={t("stats.label")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TILES.map((tile) => (
            <Link
              key={tile.key}
              href={tile.href}
              className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4 transition-colors duration-fast hover:border-border-strong"
            >
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tile.tone}`}
              >
                <Icon icon={tile.icon} size="sm" />
              </span>
              <span className="min-w-0">
                <span className="block text-xl leading-tight font-semibold">{values[tile.key]}</span>
                <span className="block text-xs leading-snug text-fg-muted">{t(`stats.${tile.key}`)}</span>
              </span>
            </Link>
          ))}
        </section>
      ) : null}

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="min-w-0 space-y-3">
            <span className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-lg font-semibold">{t("roundsTitle")}</h2>
              <Button
                size="sm"
                variant="ghost"
                label={t("seeRounds")}
                href={STUDIO_ROUTES.studioExamRounds}
              />
            </span>
            {attention.length ? (
              <ul className={LIST_CLASS}>
                {attention.slice(0, ROUNDS_LIMIT).map(({ round, title }) => (
                  <RoundRow key={round.session.id} round={round} examTitle={title} />
                ))}
              </ul>
            ) : (
              <p className={NOTE_CLASS}>{t("roundsEmpty")}</p>
            )}
          </section>

          <section className="min-w-0 space-y-3">
            <span className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-lg font-semibold">{t("lessonsTitle")}</h2>
              <Button
                size="sm"
                variant="ghost"
                label={t("seeLessons")}
                href={STUDIO_ROUTES.studioVideoLessons}
              />
            </span>
            {lessons.length ? (
              <ul className={LIST_CLASS}>
                {lessons.slice(0, LESSONS_LIMIT).map((item) => (
                  <LessonRow key={item.lesson.id} item={item} />
                ))}
              </ul>
            ) : (
              <p className={NOTE_CLASS}>{t("lessonsEmpty")}</p>
            )}
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <section className="space-y-3 rounded-card border border-border bg-surface p-5">
            <span className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">{t("classesTitle")}</h2>
              <Button size="sm" variant="ghost" label={t("seeClasses")} href={STUDIO_ROUTES.studioCohorts} />
            </span>
            {classes.length ? null : <p className="text-sm text-fg-muted">{t("classesEmpty")}</p>}
            <ul className="space-y-1">
              {classes.map(({ group, insights }) => (
                <li key={group.id}>
                  <Link
                    href={STUDIO_ROUTES.studioCohort(group.id)}
                    className="flex min-w-0 items-center gap-3 rounded-control p-2 transition-colors duration-fast hover:bg-surface-hover"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex size-9 shrink-0 items-center justify-center rounded-control text-xs font-semibold ${tileTone(group.id)}`}
                    >
                      {group.name.slice(0, 2).toLocaleUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium break-words">{group.name}</span>
                      <span className="block truncate text-xs text-fg-muted">
                        {t("classStudents", { count: group.members.length })}
                      </span>
                    </span>
                    {insights.pending ? (
                      <span className="shrink-0 rounded-control bg-warning-subtle px-2 py-1 text-xs">
                        {t("classPending", { count: insights.pending })}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

/** One running video lesson: its classes, the due date, how many finished and who is late. */
function LessonRow({ item }: { item: LessonListItem }) {
  const t = useTranslations("teaching.home"),
    locale = useLocale() as Locale;
  const { lesson, figures, current, classNames, overdue } = item;
  return (
    <li>
      <Link
        href={STUDIO_ROUTES.studioVideoLesson(lesson.id)}
        className="grid min-w-0 gap-3 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center"
      >
        <span className="min-w-0 space-y-1">
          <span className="block font-semibold break-words">{lesson.title}</span>
          <span className="block text-xs break-words text-fg-muted">
            {[
              formatList(classNames, locale),
              current ? t("lessonDue", { at: formatDateTime(current.dueAt, locale) }) : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        <span className="space-y-1">
          <span className="flex justify-between gap-2 text-xs text-fg-muted">
            <span>{t("lessonDone", { done: figures.completed, total: figures.students })}</span>
            {overdue ? (
              <span className="font-medium text-warning">{t("lessonOverdue", { count: overdue })}</span>
            ) : null}
          </span>
          <ProgressBar
            label={t("lessonProgress")}
            isLabelHidden
            value={figures.completed}
            max={Math.max(figures.students, 1)}
            variant={figures.students && figures.completed === figures.students ? "success" : "accent"}
          />
        </span>
      </Link>
    </li>
  );
}
