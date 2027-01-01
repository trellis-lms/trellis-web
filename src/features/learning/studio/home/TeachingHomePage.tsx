"use client";
import { isRouteOpen } from "@/shared/navigation/appAreas.utils";
import { useNavContext } from "@/features/shell/useNavContext";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { useMe } from "@/entities/auth/auth.queries";
import { useTeacherHome } from "@/entities/learning/home/home.queries";
import type { TeacherHome } from "@/entities/learning/home/home.types";
import { HomeBlockNote } from "@/features/learning/shared/home/HomeBlockNote";
import { RestoreGuideLink } from "@/features/learning/shared/onboarding/RestoreGuideLink";
import { tileTone } from "@/features/learning/shared/tileTone";
import { Link } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Clapperboard, ClipboardCheck, Clock, PenLine, PlayCircle, Users } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import { TeacherHomeLessonRow } from "./TeacherHomeLessonRow";
import { TeacherHomeRoundRow } from "./TeacherHomeRoundRow";
import { TeacherStartGuide } from "./TeacherStartGuide";
import { useTeacherStartGuide } from "./useTeacherStartGuide";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { HomeSkeleton } from "@/ui/loading/SkeletonShapes";

const LIST_CLASS = "divide-y divide-border overflow-hidden rounded-card border border-border bg-surface";
const NOTE_CLASS = "rounded-card border border-border bg-surface p-5 text-sm text-fg-muted";

type Tile = { key: "live" | "pending" | "lessons" | "overdue"; icon: LucideIcon; tone: string; href: string };
const TILES: readonly Tile[] = [
  { key: "pending", icon: ClipboardCheck, tone: "bg-warning-subtle", href: STUDIO_ROUTES.studioExamRounds },
  { key: "live", icon: PlayCircle, tone: "bg-info-subtle", href: STUDIO_ROUTES.studioExamRounds },
  { key: "lessons", icon: Clapperboard, tone: "bg-tint-rose", href: STUDIO_ROUTES.studioVideoLessons },
  { key: "overdue", icon: Clock, tone: "bg-tint-amber", href: STUDIO_ROUTES.studioVideoLessons },
];

const NO_VALUE = "—";

/** The teacher's home: what needs them now across exams, video lessons and classes, as the student's home does for them. */
export function TeachingHomePage() {
  const t = useTranslations("teaching.home"),
    tRoot = useTranslations();
  const home = useTeacherHome();
  const state = screenStateOf(home);
  const error = (
    <ErrorState
      title={t("title")}
      description={getApiErrorMessage(home.error, tRoot)}
      retryLabel={tRoot("common.actions.retry")}
      onRetry={() => void home.refetch()}
    />
  );
  return (
    <PageShell
      state={state}
      loading={
        <LoadingRegion>
          <HomeSkeleton />
        </LoadingRegion>
      }
      error={error}
      notFound={error}
    >
      {home.data ? <Home home={home.data} onRetry={() => void home.refetch()} /> : null}
    </PageShell>
  );
}

function Home({ home, onRetry }: { home: TeacherHome; onRetry: () => void }) {
  const t = useTranslations("teaching.home"),
    user = useMe().data,
    guide = useTeacherStartGuide(home);
  const rounds = home.rounds.data,
    lessons = home.lessons.data,
    classes = home.classes.data;
  const values = {
    pending: rounds?.toGrade,
    live: rounds?.live,
    lessons: lessons?.running,
    overdue: lessons?.overdueStudents,
  };
  const name = user?.displayName;
  // As on the student's home: a switched-off area leaves the page, with every way into it.
  const context = useNavContext();
  const hasExams = !context.closed?.has(AREA_SWITCHES.EXAMS),
    hasClasses = !context.closed?.has(AREA_SWITCHES.CLASSES),
    hasLessons = !context.closed?.has(AREA_SWITCHES.VIDEO);
  const tiles = TILES.filter((tile) => isRouteOpen(tile.href, context.closed));
  // A brand-new teacher has only zeros to count, so the guide takes the tiles' place until something moves.
  const showTiles = guide?.kind !== "card" || Object.values(values).some(Boolean);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-4">
        <span className="flex min-w-0 items-center gap-4">
          {name ? <Avatar name={name} size="lg" /> : null}
          <span className="min-w-0">
            {name ? <span className="block text-sm text-fg-brand">{t("greeting", { name })}</span> : null}
            <h1 className="text-2xl font-semibold">{t("title")}</h1>
            {classes ? (
              <span className="mt-1 block text-sm text-fg-muted">
                {t("meta", { classes: classes.total ?? 0, students: classes.students ?? 0 })}
              </span>
            ) : null}
          </span>
        </span>
        <span className="flex flex-wrap gap-2">
          {hasClasses ? (
            <Button
              variant="secondary"
              icon={<Icon icon={Users} size="sm" />}
              label={t("create.class")}
              href={STUDIO_ROUTES.studioNewCohort}
            />
          ) : null}
          {hasExams ? (
            <Button
              variant="primary"
              icon={<Icon icon={PenLine} size="sm" />}
              label={t("create.test")}
              href={STUDIO_ROUTES.studioAssessmentFromText}
            />
          ) : null}
        </span>
      </header>

      {guide?.kind === "card" ? <TeacherStartGuide guide={guide} /> : null}
      {guide?.kind === "hidden" ? <RestoreGuideLink onShow={guide.onShow} /> : null}

      {showTiles ? (
        <section
          aria-label={t("stats.label")}
          className={`grid grid-cols-2 gap-3 ${tiles.length === TILES.length ? "lg:grid-cols-4" : ""}`}
        >
          {tiles.map((tile) => (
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
                <span className="block text-xl leading-tight font-semibold">
                  {values[tile.key] ?? NO_VALUE}
                </span>
                <span className="block text-xs leading-snug text-fg-muted">{t(`stats.${tile.key}`)}</span>
              </span>
            </Link>
          ))}
        </section>
      ) : null}

      <div
        className={`grid min-w-0 items-start gap-6 ${hasClasses ? "lg:grid-cols-[minmax(0,1fr)_20rem]" : ""}`}
      >
        <div className="flex min-w-0 flex-col gap-6">
          {hasExams ? (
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
              {!rounds ? (
                <HomeBlockNote onRetry={onRetry} />
              ) : rounds.items.length ? (
                <ul className={LIST_CLASS}>
                  {rounds.items.map((round) => (
                    <TeacherHomeRoundRow key={round.id} round={round} />
                  ))}
                </ul>
              ) : (
                <p className={NOTE_CLASS}>{t("roundsEmpty")}</p>
              )}
            </section>
          ) : null}

          {hasLessons ? (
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
              {!lessons ? (
                <HomeBlockNote onRetry={onRetry} />
              ) : lessons.items.length ? (
                <ul className={LIST_CLASS}>
                  {lessons.items.map((lesson) => (
                    <TeacherHomeLessonRow key={lesson.lessonId} lesson={lesson} />
                  ))}
                </ul>
              ) : (
                <p className={NOTE_CLASS}>{t("lessonsEmpty")}</p>
              )}
            </section>
          ) : null}
        </div>

        {hasClasses ? (
          <aside className="flex min-w-0 flex-col gap-4">
            <section className="space-y-3 rounded-card border border-border bg-surface p-5">
              <span className="flex items-center justify-between gap-2">
                <h2 className="font-semibold">{t("classesTitle")}</h2>
                <Button
                  size="sm"
                  variant="ghost"
                  label={t("seeClasses")}
                  href={STUDIO_ROUTES.studioCohorts}
                />
              </span>
              {!classes ? (
                <HomeBlockNote onRetry={onRetry} />
              ) : classes.items.length ? null : (
                <p className="text-sm text-fg-muted">{t("classesEmpty")}</p>
              )}
              <ul className="space-y-1">
                {classes?.items.map((group) => (
                  <li key={group.classId}>
                    <Link
                      href={STUDIO_ROUTES.studioCohort(group.classId)}
                      className="flex min-w-0 items-center gap-3 rounded-control p-2 transition-colors duration-fast hover:bg-surface-hover"
                    >
                      <span
                        aria-hidden="true"
                        className={`flex size-9 shrink-0 items-center justify-center rounded-control text-xs font-semibold ${tileTone(group.classId)}`}
                      >
                        {group.name.slice(0, 2).toLocaleUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium break-words">{group.name}</span>
                        <span className="block truncate text-xs text-fg-muted">
                          {t("classStudents", { count: group.students ?? 0 })}
                        </span>
                      </span>
                      {group.toGrade ? (
                        <span className="shrink-0 rounded-control bg-warning-subtle px-2 py-1 text-xs">
                          {t("classPending", { count: group.toGrade })}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
