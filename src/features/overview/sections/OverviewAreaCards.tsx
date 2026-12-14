"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Link } from "@/i18n/navigation";
import { TEACHING_COURSE_STATUSES } from "@/entities/overview/overview.constants";
import type { Overview } from "@/entities/overview/overview.types";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { LEARNER_PREVIEW_ROUTES } from "@/shared/constants/routes/learnerPreview.routes";

export function LearningOverview({ data }: { data: Overview["learning"] }) {
  const t = useTranslations("overview");
  return (
    <div className="space-y-5">
      <p className="text-sm text-fg-muted">
        {t("learningCounts", { courses: data.courseCount, classes: data.classes, due: data.due })}
      </p>
      {data.continueCourse ? (
        <div className="space-y-3">
          <Link href={data.continueCourse.href} className="font-semibold text-fg-brand">
            {data.continueCourse.title}
          </Link>
          <ProgressBar label={t("courseProgress")} value={data.continueCourse.progress} />
        </div>
      ) : null}
      <p className="text-sm">
        {t("weeklyProgress", { completed: data.weeklyCompleted, target: data.weeklyTarget })}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button href={LEARNING_ROUTES.learn} label={t("openLearning")} />
        <Button href={LEARNER_PREVIEW_ROUTES.classes} label={t("joinClass")} variant="ghost" />
      </div>
    </div>
  );
}
export function TeachingOverview({ data }: { data: Overview["teaching"] }) {
  const t = useTranslations("overview");
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-3 gap-3">
        {TEACHING_COURSE_STATUSES.map((status) => (
          <div key={status}>
            <dt className="text-xs text-fg-muted">{t(`status.${status}`)}</dt>
            <dd className="mt-1 text-2xl font-semibold">{data[status]}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-fg-muted">
        {t("teachingCounts", { classes: data.classes, students: data.students, grading: data.grading })}
      </p>
      {data.recentCourse ? (
        <div className="space-y-2">
          <Link href={data.recentCourse.href} className="font-semibold text-fg-brand">
            {data.recentCourse.title}
          </Link>
          <p className="text-xs text-fg-muted">{t("previewPending")}</p>
          <Button label={t("preview")} isDisabled size="sm" />
        </div>
      ) : null}
      <QuickCreate />
      <Button href={STUDIO_ROUTES.studioHome} label={t("openTeaching")} />
    </div>
  );
}
export function QuickCreate() {
  const t = useTranslations("overview");
  return (
    <div className="flex flex-wrap gap-2">
      <Button href={STUDIO_ROUTES.studioNewCourse} label={t("createCourse")} size="sm" />
      <Button href={STUDIO_ROUTES.studioCohorts} label={t("createClass")} size="sm" />
      <Button href={STUDIO_ROUTES.studioAssessments} label={t("createTest")} size="sm" />
    </div>
  );
}
export function LearningOnboarding() {
  const t = useTranslations("overview");
  return (
    <div className="space-y-4">
      <p className="text-sm text-fg-muted">{t("emptyLearning")}</p>
      <div className="flex flex-wrap gap-2">
        <Button href={LEARNER_PREVIEW_ROUTES.classes} label={t("joinClass")} />
        <Button href={LEARNING_ROUTES.catalog} label={t("browse")} variant="ghost" />
      </div>
    </div>
  );
}
export function TeachingOnboarding() {
  const t = useTranslations("overview");
  return (
    <div className="space-y-4">
      <p className="text-sm text-fg-muted">{t("emptyTeaching")}</p>
      <QuickCreate />
    </div>
  );
}
