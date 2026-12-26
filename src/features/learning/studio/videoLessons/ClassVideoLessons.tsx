"use client";
import { VIDEO_PROGRESS_STATES as STATE } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  assignmentRoster,
  assignmentsForCohort,
  assignedLesson,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { ClassVideoList } from "./ClassVideoList";

/** The video lessons the sample store gave to one class. */
export function ClassVideoLessons({ cohortId }: { cohortId: string }) {
  const { model, classNow } = useInstructorPreview();
  const rows = assignmentsForCohort(model, cohortId).flatMap((assignment) => {
    const lesson = assignedLesson(model, assignment);
    if (!lesson) return [];
    const roster = assignmentRoster(model, assignment, lesson, assignment.cancelledAt ?? classNow).filter(
      (row) => row.cohort.id === cohortId,
    );
    return [
      {
        id: assignment.id,
        lessonId: lesson.id,
        title: lesson.title,
        dueAt: assignment.dueAt,
        isCancelled: Boolean(assignment.cancelledAt),
        done: roster.filter((row) => row.state === STATE.COMPLETED).length,
        total: roster.length,
      },
    ];
  });
  return <ClassVideoList rows={rows} />;
}
