"use client";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { MessageSquare } from "@/ui/icons/lucide";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { ReturnButton } from "@/features/learning/shared/navigation/ReturnButton";
import { tileTone } from "@/features/learning/shared/tileTone";
import { LearnerRoundRow } from "../assignments/LearnerRoundRow";
import { POST_PAGE_SIZE } from "@/entities/classPosts/classPosts.constants";
import { postsForStudent } from "@/entities/instructor/classPosts/classPosts.preview";
import { SampleStudentChallenges } from "../liveChallenge/SampleStudentChallenges";
import { StudentPostList, StudentPostSection } from "./posts/StudentPostList";
import { StudentStatTiles } from "./StudentStatTiles";
import { resultForRound } from "./studentClasses.utils";
import { useStudentClasses } from "./useStudentClasses";
import { TrailName } from "@/shared/navigation/TrailName";

/** One class as its student sees it: the teacher, the classmates, and every exam given to it with the student's score. */
export function StudentClassDetail({ classId, from }: { classId: string; from?: string | undefined }) {
  const t = useTranslations("learnerClasses"),
    { available, classes, memberId, preview } = useStudentClasses();
  const isExamsOpen = useIsAreaOpen(AREA_SWITCHES.EXAMS);
  const back = <ReturnButton from={from} fallback={LEARNING_ROUTES.myClasses} />;
  if (!available || !preview)
    return <EmptyState title={t("list.title")} description={t("detail.unavailable")} />;
  const item = classes.find((entry) => entry.group.id === classId);
  if (!item)
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {back}
        <EmptyState title={t("detail.notFound")} description={t("detail.notFoundHint")} />
      </div>
    );
  const { group, rounds, results, figures } = item;
  const classmates = [...group.members].sort((a, b) =>
    a.id === memberId ? -1 : b.id === memberId ? 1 : a.name.localeCompare(b.name),
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      <header className="flex min-w-0 items-start gap-4">
        <span
          aria-hidden="true"
          className={`flex size-14 shrink-0 items-center justify-center rounded-card text-lg font-semibold ${tileTone(group.id)}`}
        >
          {group.name.slice(0, 2).toLocaleUpperCase()}
        </span>
        <span className="min-w-0">
          <TrailName name={group.name} />
          <h1 className="text-2xl font-semibold break-words">{group.name}</h1>
          <p className="mt-1 text-sm text-fg-muted">
            {t("card.teacher", { name: group.instructorName })} ·{" "}
            {t("card.members", { count: group.members.length })}
          </p>
          <p className="mt-2 max-w-2xl text-sm">{group.personal.description || t("detail.noDescription")}</p>
          {group.personal.archived ? (
            <span className="mt-2 inline-block">
              <Badge variant="neutral" label={t("list.archived")} />
            </span>
          ) : null}
        </span>
      </header>

      {isExamsOpen ? <StudentStatTiles figures={figures} /> : null}

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-6">
          {isExamsOpen ? <SampleStudentChallenges classId={group.id} memberId={memberId} /> : null}
          <StudentPostSection>
            <PagedList
              items={postsForStudent(preview.model, memberId).filter((post) => post.classId === group.id)}
              pageSize={POST_PAGE_SIZE}
            >
              {(page) => <StudentPostList posts={page} />}
            </PagedList>
          </StudentPostSection>
          <section hidden={!isExamsOpen} className="min-w-0 space-y-3">
            <h2 className="text-lg font-semibold">{t("detail.examsTitle")}</h2>
            {rounds.length ? (
              <PagedList items={rounds} pageSize={LIST_PAGE_SIZES.ROWS}>
                {(page) => (
                  <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                    {page.map((round) => (
                      <LearnerRoundRow
                        key={round.id}
                        round={round}
                        result={resultForRound(results, round.id)}
                        hideClass
                      />
                    ))}
                  </ul>
                )}
              </PagedList>
            ) : (
              <p className="rounded-card border border-border bg-surface p-5 text-sm text-fg-muted">
                {t("detail.examsEmpty")}
              </p>
            )}
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <section className="space-y-3 rounded-card border border-border bg-surface p-5">
            <h2 className="text-sm font-semibold text-fg-muted">{t("detail.teacherTitle")}</h2>
            <span className="flex items-center gap-3">
              <Avatar name={group.instructorName} size="md" />
              <span className="min-w-0 font-medium break-words">{group.instructorName}</span>
            </span>
            {isReleaseRouteAvailable(LEARNING_ROUTES.learnMessages) ? (
              <>
                <p className="text-xs text-fg-muted">{t("detail.teacherNote")}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Icon icon={MessageSquare} size="sm" />}
                  label={t("detail.message")}
                  href={LEARNING_ROUTES.learnMessages}
                />
              </>
            ) : null}
          </section>
          <section className="space-y-3 rounded-card border border-border bg-surface p-5">
            <h2 className="text-sm font-semibold text-fg-muted">
              {t("detail.classmatesTitle")} · {group.members.length}
            </h2>
            <PagedList items={classmates} pageSize={LIST_PAGE_SIZES.PEOPLE}>
              {(page) => (
                <ul className="space-y-2">
                  {page.map((member) => (
                    <li key={member.id} className="flex min-w-0 items-center gap-2">
                      <Avatar name={member.name} size="sm" />
                      <span className="min-w-0 truncate text-sm">{member.name}</span>
                      {member.id === memberId ? <Badge variant="info" label={t("detail.you")} /> : null}
                    </li>
                  ))}
                </ul>
              )}
            </PagedList>
          </section>
        </aside>
      </div>
    </div>
  );
}
