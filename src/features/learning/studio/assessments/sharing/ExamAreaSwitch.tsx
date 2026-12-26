"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";

export const EXAM_AREA_VIEWS = { MINE: "mine", SHARED: "shared" } as const;
const VIEWS = [
  { key: EXAM_AREA_VIEWS.MINE, href: STUDIO_ROUTES.studioAssessments },
  { key: EXAM_AREA_VIEWS.SHARED, href: STUDIO_ROUTES.studioSharedExams },
] as const;

/** The teacher's own exams and the ones other people shared with them. */
export function ExamAreaSwitch({ current }: { current: (typeof VIEWS)[number]["key"] }) {
  const t = useTranslations("examSharing.switch");
  return (
    <nav aria-label={t("label")} className="flex flex-wrap gap-2">
      {VIEWS.map((view) => (
        <Button
          key={view.key}
          size="sm"
          variant={view.key === current ? "primary" : "secondary"}
          aria-current={view.key === current ? "page" : undefined}
          label={t(view.key)}
          href={view.href}
        />
      ))}
    </nav>
  );
}
