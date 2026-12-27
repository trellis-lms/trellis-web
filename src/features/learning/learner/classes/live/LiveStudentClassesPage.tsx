"use client";
import { GUIDE_ROLES } from "@/entities/guides/guides.constants";
import { TOUR_STEP_IDS, TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useMyClasses } from "@/entities/classes/classes.queries";
import type { MyClassListItem } from "@/entities/classes/classes.types";
import { tileTone } from "@/features/learning/shared/tileTone";
import { Link } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { LiveJoinClassForm } from "./LiveJoinClassForm";

const SKELETON_CARDS = 2;

/** My classes on the server: a card per class the student is in, and the box to join one. */
export function LiveStudentClassesPage() {
  const t = useTranslations("learnerClasses"),
    tRoot = useTranslations();
  const classes = useMyClasses();
  const items = classes.data ?? [];
  const teachers = new Set(items.map((item) => item.teacherName)).size;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("list.title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("live.intro")}</p>
        {items.length ? (
          <p className="mt-1 text-xs text-fg-muted">{t("list.meta", { count: items.length, teachers })}</p>
        ) : null}
      </header>
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        {classes.isPending ? (
          <div role="status" aria-label={t("live.loading")} className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: SKELETON_CARDS }, (_, slot) => (
              <Skeleton key={slot} height={96} />
            ))}
          </div>
        ) : classes.isError ? (
          <ErrorState
            title={t("live.loadFailed")}
            description={getApiErrorMessage(classes.error, tRoot)}
            retryLabel={t("live.retry")}
            onRetry={() => void classes.refetch()}
          />
        ) : items.length ? (
          <ul className="grid min-w-0 gap-4 md:grid-cols-2">
            {items.map((item) => (
              <li key={item.id} className="min-w-0">
                <ClassCard item={item} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={t("list.empty")}
            description={t("list.emptyHint")}
            actions={<TourLink role={GUIDE_ROLES.STUDENT} stepId={TOUR_STEP_IDS.JOIN} />}
          />
        )}
        <div id={TOUR_TARGETS.JOIN} className="min-w-0 rounded-card">
          <LiveJoinClassForm />
        </div>
      </div>
    </div>
  );
}

function ClassCard({ item }: { item: MyClassListItem }) {
  const t = useTranslations("learnerClasses");
  return (
    <Link
      href={LEARNING_ROUTES.classDetail(item.id)}
      className="group flex h-full min-w-0 items-start gap-3 rounded-card border border-border bg-surface p-5 transition-colors duration-fast hover:border-border-strong"
    >
      <span
        aria-hidden
        className={`flex size-11 shrink-0 items-center justify-center rounded-control text-sm font-semibold ${tileTone(item.id)}`}
      >
        {Array.from(item.name).slice(0, 2).join("").toLocaleUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold break-words group-hover:underline">{item.name}</span>
        <span className="mt-1 block text-xs text-fg-muted">
          {t("card.teacher", { name: item.teacherName })} ·{" "}
          {t("card.members", { count: item.studentCount ?? 0 })}
        </span>
        {item.archived ? (
          <span className="mt-2 inline-block">
            <Badge variant="neutral" label={t("list.archived")} />
          </span>
        ) : null}
      </span>
    </Link>
  );
}
