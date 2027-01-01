"use client";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { isRouteOpen } from "@/shared/navigation/appAreas.utils";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { useMe } from "@/entities/auth/auth.queries";
import type { AssignmentItem } from "@/entities/examRounds/examRounds.types";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import { useInvalidateHome, useLearnerHome } from "@/entities/learning/home/home.queries";
import type { LearnerHome } from "@/entities/learning/home/home.types";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { HomeBlockNote } from "@/features/learning/shared/home/HomeBlockNote";
import { tileTone } from "@/features/learning/shared/tileTone";
import { Link } from "@/i18n/navigation";
import { isClassesMocked } from "@/mocks/domains";
import { getApiErrorMessage } from "@/shared/api/errors";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { screenStateOf } from "@/shared/lib/screenState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { PageShell } from "@/ui/layout/PageShell";
import { AssignmentRow } from "../assignments/live/AssignmentRow";
import { StudentStatTiles } from "../classes/StudentStatTiles";
import { HomeResults } from "./HomeResults";
import { HomeStudyToday } from "./HomeStudyToday";
import { HomeVideosSection } from "./HomeVideosSection";
import { useStudentStartGuide } from "./useStudentStartGuide";
import { RestoreGuideLink } from "@/features/learning/shared/onboarding/RestoreGuideLink";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";
import { HomeSkeleton } from "@/ui/loading/SkeletonShapes";

// Only a student with steps left sees it.
const StudentStartGuide = dynamic(() => import("./StudentStartGuide").then((m) => m.StudentStartGuide), {
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-40" />
    </LoadingRegion>
  ),
});
// Mocked classes join through the sample store, real ones through the server.
const JoinClassForm = dynamic(() => import("../classes/JoinClassForm").then((m) => m.JoinClassForm), {
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-28" />
    </LoadingRegion>
  ),
});
const LiveJoinClassForm = dynamic(
  () => import("../classes/live/LiveJoinClassForm").then((m) => m.LiveJoinClassForm),
  {
    loading: () => (
      <LoadingRegion>
        <BlockSkeleton className="h-28" />
      </LoadingRegion>
    ),
  },
);

const LIST_CLASS = "divide-y divide-border overflow-hidden rounded-card border border-border bg-surface";
const NOTE_CLASS = "rounded-card border border-border bg-surface p-5 text-sm text-fg-muted";

/** The student's home: what to do next, what is coming, the latest results, their study and classes. */
export function StudentHome() {
  const t = useTranslations("learnerClasses"),
    tRoot = useTranslations();
  const home = useLearnerHome();
  const error = (
    <ErrorState
      title={t("home.title")}
      description={getApiErrorMessage(home.error, tRoot)}
      retryLabel={tRoot("common.actions.retry")}
      onRetry={() => void home.refetch()}
    />
  );
  return (
    <PageShell
      state={screenStateOf(home)}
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

function AssignmentList({ items }: { items: readonly AssignmentItem[] }) {
  return (
    <ul className={LIST_CLASS}>
      {items.map((item) => (
        <li key={`${item.kind}:${item.id}`}>
          <AssignmentRow item={item} />
        </li>
      ))}
    </ul>
  );
}

function Home({ home, onRetry }: { home: LearnerHome; onRetry: () => void }) {
  const t = useTranslations("learnerClasses"),
    user = useMe().data,
    guide = useStudentStartGuide(home);
  const linkBack = useReturnLink();
  const invalidateHome = useInvalidateHome();
  const assignments = home.assignments.data,
    results = home.results.data,
    classes = home.classes.data;
  const figures = {
    toDo: assignments?.toDo ?? null,
    handedIn: results?.handedIn ?? null,
    videosDone: assignments?.videosDone ?? null,
    waiting: results?.waiting ?? null,
    average: results?.averageShare === undefined ? null : results.averageShare * GRADE_SCALE,
  };
  const name = user?.displayName ?? "";
  // A student with no class and no hand-in has only zeros to count; the guide stands in for them.
  const showTiles = guide?.kind !== "card" || Boolean(classes?.total) || Boolean(results?.handedIn);
  const Join = isClassesMocked() ? JoinClassForm : LiveJoinClassForm;
  // A switched-off area's blocks leave the page. The server marks them unavailable too, but in an
  // open area that same mark is a failed read, and says so.
  const { closed } = useAreaSwitches();
  const hasExams = !closed.has(AREA_SWITCHES.EXAMS),
    hasClasses = !closed.has(AREA_SWITCHES.CLASSES),
    hasStudy = isRouteOpen(LEARNING_ROUTES.review, closed),
    hasVideo = isRouteOpen(VIDEO_STUDY_ROUTES.library, closed);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex min-w-0 items-center gap-4">
        {name ? <Avatar name={name} size="lg" /> : null}
        <span className="min-w-0">
          {name ? <span className="block text-sm text-fg-brand">{t("home.greeting", { name })}</span> : null}
          <h1 className="text-2xl font-semibold">{t("home.title")}</h1>
          {hasClasses && classes && assignments ? (
            <span className="mt-1 block text-sm text-fg-muted">
              {t("home.meta", { classes: classes.total ?? 0, due: assignments.toDo ?? 0 })}
            </span>
          ) : null}
        </span>
      </header>

      {guide?.kind === "card" ? <StudentStartGuide guide={guide} /> : null}
      {guide?.kind === "hidden" ? <RestoreGuideLink onShow={guide.onShow} /> : null}

      {showTiles ? <StudentStatTiles figures={figures} hasExams={hasExams} /> : null}

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="min-w-0 space-y-3">
            <span className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-lg font-semibold">{t("home.toDoTitle")}</h2>
              <Button
                size="sm"
                variant="ghost"
                label={t("home.seeAssignments")}
                href={LEARNING_ROUTES.assignments}
              />
            </span>
            {!assignments ? (
              <HomeBlockNote onRetry={onRetry} />
            ) : assignments.toDoItems.length ? (
              <AssignmentList items={assignments.toDoItems} />
            ) : (
              <p className={NOTE_CLASS}>{t("home.toDoEmpty")}</p>
            )}
          </section>

          {assignments?.upcomingItems.length ? (
            <section className="min-w-0 space-y-3">
              <h2 className="text-lg font-semibold">{t("home.upcomingTitle")}</h2>
              <AssignmentList items={assignments.upcomingItems} />
            </section>
          ) : null}

          {hasExams ? (
            <section className="min-w-0 space-y-3">
              <span className="flex flex-wrap items-end justify-between gap-2">
                <h2 className="text-lg font-semibold">{t("home.resultsTitle")}</h2>
                <Button
                  size="sm"
                  variant="ghost"
                  label={t("home.seeResults")}
                  href={LEARNING_ROUTES.results}
                />
              </span>
              {!results ? (
                <HomeBlockNote onRetry={onRetry} />
              ) : results.items.length ? (
                <HomeResults results={results.items} />
              ) : (
                <p className={NOTE_CLASS}>{t("home.resultsEmpty")}</p>
              )}
            </section>
          ) : null}

          {hasVideo ? <HomeVideosSection videos={home.videos.data} onRetry={onRetry} /> : null}
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          {/* The minutes, streak and cards are all counted by video study. */}
          {hasVideo ? <HomeStudyToday home={home} onRetry={onRetry} hasStudy={hasStudy} /> : null}
          {hasClasses ? (
            <section className="space-y-3 rounded-card border border-border bg-surface p-5">
              <span className="flex items-center justify-between gap-2">
                <h2 className="font-semibold">{t("home.classesTitle")}</h2>
                <Button
                  size="sm"
                  variant="ghost"
                  label={t("home.seeClasses")}
                  href={LEARNING_ROUTES.myClasses}
                />
              </span>
              {!classes ? (
                <HomeBlockNote onRetry={onRetry} />
              ) : classes.items.length ? null : (
                <p className="text-sm text-fg-muted">{t("list.emptyHint")}</p>
              )}
              <ul className="space-y-1">
                {classes?.items.map((item) => (
                  <li key={item.classId}>
                    <Link
                      href={linkBack(LEARNING_ROUTES.classDetail(item.classId))}
                      className="flex min-w-0 items-center gap-3 rounded-control p-2 transition-colors duration-fast hover:bg-surface-hover"
                    >
                      <span
                        aria-hidden="true"
                        className={`flex size-9 shrink-0 items-center justify-center rounded-control text-xs font-semibold ${tileTone(item.classId)}`}
                      >
                        {item.name.slice(0, 2).toLocaleUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium break-words">{item.name}</span>
                        <span className="block truncate text-xs text-fg-muted">
                          {t("card.teacher", { name: item.teacherName })}
                        </span>
                      </span>
                      {item.toDo ? (
                        <span className="shrink-0 rounded-control bg-info-subtle px-2 py-1 text-xs">
                          {t("card.toDoBadge", { count: item.toDo })}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {hasClasses ? <Join onJoined={() => void invalidateHome()} /> : null}
        </aside>
      </div>
    </div>
  );
}
