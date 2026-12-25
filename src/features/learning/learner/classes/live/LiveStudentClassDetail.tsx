"use client";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useMyClass } from "@/entities/classes/classes.queries";
import { ReturnButton } from "@/features/learning/shared/navigation/ReturnButton";
import { tileTone } from "@/features/learning/shared/tileTone";
import { isLiveChallengeMocked } from "@/mocks/domains";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { TrailName } from "@/shared/navigation/TrailName";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ServerStudentChallenges } from "../../liveChallenge/ServerStudentChallenges";
import { LiveStudentClassPosts } from "./LiveStudentClassPosts";

/** One class as its student sees it: the teacher, what they posted, and the classmates' names. */
export function LiveStudentClassDetail({ classId, from }: { classId: string; from?: string | undefined }) {
  const t = useTranslations("learnerClasses"),
    tRoot = useTranslations();
  const teachingClass = useMyClass(classId);
  const back = <ReturnButton from={from} fallback={LEARNING_ROUTES.myClasses} />;

  if (teachingClass.isPending)
    return (
      <div role="status" aria-label={t("live.loading")} className="flex flex-col gap-4">
        {back}
        <Skeleton height={96} />
      </div>
    );
  if (teachingClass.isError)
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {back}
        {ApiError.is(teachingClass.error) && teachingClass.error.status === HTTP_STATUS.NOT_FOUND ? (
          <EmptyState title={t("detail.notFound")} description={t("detail.notFoundHint")} />
        ) : (
          <ErrorState
            title={t("live.loadFailed")}
            description={getApiErrorMessage(teachingClass.error, tRoot)}
            retryLabel={t("live.retry")}
            onRetry={() => void teachingClass.refetch()}
          />
        )}
      </div>
    );

  const item = teachingClass.data;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      <TrailName name={item.name} />
      <header className="flex min-w-0 items-start gap-4">
        <span
          aria-hidden
          className={`flex size-14 shrink-0 items-center justify-center rounded-card text-lg font-semibold ${tileTone(item.id)}`}
        >
          {Array.from(item.name).slice(0, 2).join("").toLocaleUpperCase()}
        </span>
        <span className="min-w-0">
          <h1 className="text-2xl font-semibold break-words">{item.name}</h1>
          <p className="mt-1 text-sm text-fg-muted">
            {t("card.teacher", { name: item.teacherName })} ·{" "}
            {t("card.members", { count: item.classmates.length })}
          </p>
          <p className="mt-2 max-w-2xl text-sm break-words">
            {item.description || t("detail.noDescription")}
          </p>
          {item.archived ? (
            <span className="mt-2 inline-block">
              <Badge variant="neutral" label={t("list.archived")} />
            </span>
          ) : null}
        </span>
      </header>
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-6">
          {isLiveChallengeMocked() ? null : <ServerStudentChallenges classId={item.id} />}
          <LiveStudentClassPosts classId={item.id} />
        </div>
        <section className="min-w-0 space-y-3" aria-labelledby="classmates">
          <h2 id="classmates" className="text-lg font-semibold">
            {t("detail.classmatesTitle")}
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {item.classmates.map((name, index) => (
              <li key={`${name}:${index}`} className="flex min-w-0 items-center gap-3 px-4 py-3">
                <Avatar name={name} size="sm" />
                <span className="truncate text-sm">{name}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
