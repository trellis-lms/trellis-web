"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import type { Locale } from "@/i18n/routing";
import { useRouter } from "@/i18n/navigation";
import {
  assignedLesson,
  assignmentStandings,
  findQuiz,
  findVideoLesson,
  sentenceFigures,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoAssignment, VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useTimeLeft } from "@/features/learning/shared/content/useTimeLeft";
import { Send } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { AssignmentRoster } from "./AssignmentRoster";
import { AssignmentTiles } from "./AssignmentTiles";
import { LessonSentences, LessonVocabulary } from "./LessonContent";
import { LessonHeaderCard } from "./LessonHeaderCard";
import { PANEL_CLASS } from "./videoLessonDetail.constants";
import { WeakSentencesPanel } from "./WeakSentencesPanel";
import { TrailName } from "@/shared/navigation/TrailName";

// Loaded on its own so pages that never need it stay light.
const AssignVideoDialog = dynamic(() =>
  import("./AssignVideoDialog").then((module) => module.AssignVideoDialog),
);

/** One lesson: who to remind, which sentences to teach again, and what the lesson is made of. */
export function VideoLessonDetail({
  lessonId,
  opensAssign = false,
}: {
  lessonId: string;
  /** Straight from saving: the teacher asked to assign, so the dialog is already open. */
  opensAssign?: boolean;
}) {
  const t = useTranslations("videoLessons.detail"),
    preview = useInstructorPreview();
  const router = useRouter();
  const [assigning, setAssigning] = useState(opensAssign);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const lesson = findVideoLesson(preview.model, lessonId);
  if (!lesson || lesson.ownerId !== preview.userId)
    return (
      <EmptyState
        title={t("notFoundTitle")}
        description={t("notFoundNote")}
        actions={<Button variant="secondary" label={t("toList")} href={STUDIO_ROUTES.studioVideoLessons} />}
      />
    );
  const assignments = preview.model.videoAssignments.filter((item) => item.lessonId === lesson.id);
  const current = assignments.find((item) => item.id === pickedId) ?? assignments[0];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <TrailName name={lesson.title || t("untitled")} />
      <LessonHeaderCard lesson={lesson} onAssign={() => setAssigning(true)} />
      {current ? (
        <AssignmentView
          // A new assignment starts with its drawer and dialog closed.
          key={current.id}
          assignment={current}
          assignments={assignments}
          lesson={assignedLesson(preview.model, current) ?? lesson}
          onPick={setPickedId}
        />
      ) : (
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
            {lesson.isDraft ? null : (
              <span className="shrink-0">
                <Button
                  variant="secondary"
                  icon={<Icon icon={Send} size="sm" />}
                  label={t("pickClass")}
                  onClick={() => setAssigning(true)}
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
      {assigning && !lesson.isDraft ? (
        <AssignVideoDialog
          lesson={lesson}
          onClose={() => {
            setAssigning(false);
            // Otherwise a reload would open the dialog again.
            if (opensAssign) router.replace(STUDIO_ROUTES.studioVideoLesson(lesson.id));
          }}
        />
      ) : null}
    </div>
  );
}

function AssignmentView({
  assignment,
  assignments,
  lesson,
  onPick,
}: {
  assignment: VideoAssignment;
  assignments: readonly VideoAssignment[];
  lesson: VideoLesson;
  onPick: (id: string) => void;
}) {
  const t = useTranslations("videoLessons.detail"),
    tSteps = useTranslations("videoLessons.steps"),
    locale = useLocale() as Locale,
    timeLeft = useTimeLeft(),
    { model, classNow } = useInstructorPreview();
  const rows = assignmentStandings(model, assignment, lesson, classNow);
  const figures = sentenceFigures(lesson, rows);
  const classNames = (item: VideoAssignment) =>
    model.teachingCohorts
      .filter((cohort) => item.cohortIds.includes(cohort.id))
      .map((cohort) => cohort.name)
      .join(", ");
  const savedCounts = new Map(
    lesson.vocabulary.map((word) => [
      word.id,
      rows.filter((row) => row.progress?.savedWordIds.includes(word.id)).length,
    ]),
  );
  return (
    <>
      <div className="flex min-w-0 flex-col gap-3 pt-2 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold break-words">{classNames(assignment)}</h2>
          <p className="mt-1 text-sm text-fg-muted">
            {t("window", {
              opens: formatDateTime(assignment.opensAt, locale),
              due: formatDateTime(assignment.dueAt, locale),
              left: timeLeft(assignment.dueAt, classNow),
            })}
          </p>
          <p className="mt-1 text-sm text-fg-muted">
            {assignment.steps.map((step) => tSteps(`${step}.title`)).join(" · ")}
          </p>
          {assignment.pinned ? <p className="mt-1 text-sm text-fg-muted">{t("pinnedNote")}</p> : null}
        </div>
        {assignments.length > 1 ? (
          <div className="w-full md:w-80">
            <Selector
              label={t("pickAssignment")}
              value={assignment.id}
              onChange={onPick}
              options={assignments.map((item) => ({
                value: item.id,
                label: t("assignmentOption", {
                  name: classNames(item),
                  due: formatDateTime(item.dueAt, locale),
                }),
              }))}
            />
          </div>
        ) : null}
      </div>
      <AssignmentTiles rows={rows} />
      {/* Two columns that each fill up on their own; on a phone the weak sentences come before the content. */}
      <div className="flex min-w-0 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)] lg:items-start">
        <div className="contents min-w-0 gap-4 lg:flex lg:flex-col">
          <AssignmentRoster
            assignment={assignment}
            lesson={lesson}
            rows={rows}
            quiz={findQuiz(model, assignment)}
          />
          <LessonSentences className="order-2 lg:order-none" lesson={lesson} figures={figures} />
        </div>
        <div className="contents min-w-0 gap-4 lg:flex lg:flex-col">
          <WeakSentencesPanel lesson={lesson} figures={figures} />
          <LessonVocabulary className="order-3 lg:order-none" lesson={lesson} savedCounts={savedCounts} />
        </div>
      </div>
    </>
  );
}
