"use client";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TrailName } from "@/shared/navigation/TrailName";
import { Send } from "@/ui/icons/lucide";
import { LessonSentences, LessonVocabulary } from "./LessonContent";
import { LessonHeaderCard, type LessonHeader } from "./LessonHeaderCard";
import { PANEL_CLASS } from "./videoLessonDetail.constants";

type Props = {
  lesson: LessonHeader;
  onAssign: () => void;
  /** How the class is doing, or null while the lesson was given to nobody. */
  report: ReactNode;
};

/** One lesson: what it is made of, and how the class is doing once there is a class. */
export function LessonPage({ lesson, onAssign, report }: Props) {
  const t = useTranslations("videoLessons.detail");
  const isClassesOpen = useIsAreaOpen(AREA_SWITCHES.CLASSES);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <TrailName name={lesson.title || t("untitled")} />
      <LessonHeaderCard lesson={lesson} onAssign={onAssign} />
      {report ?? (
        <>
          <section
            className={`${PANEL_CLASS} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between`}
          >
            <div className="min-w-0">
              <h2 className="font-semibold">{t(lesson.isDraft ? "draftTitle" : "noAssignmentsTitle")}</h2>
              <p className="mt-1 text-sm text-fg-muted">
                {t(lesson.isDraft ? "draftNote" : "noAssignmentsNote")}
              </p>
            </div>
            {lesson.isDraft || !isClassesOpen ? null : (
              <span className="shrink-0">
                <Button
                  variant="secondary"
                  icon={<Icon icon={Send} size="sm" />}
                  label={t("pickClass")}
                  onClick={onAssign}
                />
              </span>
            )}
          </section>
          <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
            <LessonSentences lesson={lesson} />
            <LessonVocabulary lesson={lesson} />
          </div>
        </>
      )}
    </div>
  );
}
