"use client";
import { TOUR_STEP_IDS, TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { JoinClassForm } from "./JoinClassForm";
import { StudentClassCard } from "./StudentClassCard";
import { StudentStatTiles } from "./StudentStatTiles";
import { useStudentClasses } from "./useStudentClasses";

/** My classes: the student's figures across classes, a way to join one, then a card per class. */
export function StudentClassesPage() {
  const t = useTranslations("learnerClasses"),
    { available, classes, figures } = useStudentClasses();
  if (!available) return <EmptyState title={t("list.title")} description={t("detail.unavailable")} />;
  const teachers = new Set(classes.map((item) => item.group.instructorId)).size;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("list.title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("list.intro")}</p>
        {classes.length ? (
          <p className="mt-1 text-xs text-fg-muted">{t("list.meta", { count: classes.length, teachers })}</p>
        ) : null}
      </header>

      {/* Before the first class every figure is zero, so the code box is all the page needs. */}
      {classes.length ? <StudentStatTiles figures={figures} /> : null}

      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        {classes.length ? (
          <ul className="grid min-w-0 gap-4 md:grid-cols-2">
            {classes.map((item) => (
              <li key={item.group.id} className="min-w-0">
                <StudentClassCard item={item} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={t("list.empty")}
            description={t("list.emptyHint")}
            actions={<TourLink role={START_GUIDE_ROLES.STUDENT} stepId={TOUR_STEP_IDS.JOIN} />}
          />
        )}
        <div id={TOUR_TARGETS.JOIN} className="min-w-0 rounded-card">
          <JoinClassForm />
        </div>
      </div>
    </div>
  );
}
