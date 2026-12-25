"use client";
import { useTranslations } from "next-intl";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { toQuizStanding, toRosterStatus, toStep } from "@/entities/videoLessons/videoLessons.mappers";
import { useVideoAssignmentStudent } from "@/entities/videoLessons/videoLessons.queries";
import { toStudentProgress } from "@/entities/videoLessons/videoLessons.report";
import type { RosterStudentDto, VideoAssignmentDto } from "@/entities/videoLessons/videoLessons.types";
import { StudentResultDrawer } from "../detail/StudentResultDrawer";
import { LessonQueryState } from "./LessonQueryState";

type Props = {
  assignment: VideoAssignmentDto;
  student: RosterStudentDto & { name: string };
  /** Where the student stands, already in words. */
  activity: string;
  lesson: VideoLessonDraft;
  onClose: () => void;
};

/** One student's work, read when the drawer opens: the roster only carries totals. */
export function LiveStudentDrawer({ assignment, student, activity, lesson, onClose }: Props) {
  const t = useTranslations("videoLessons.detail.result");
  const work = useVideoAssignmentStudent(assignment.id, student.studentId);
  return (
    <StudentResultDrawer
      student={{
        name: student.name,
        status: toRosterStatus(student.status),
        quiz: toQuizStanding(student.quiz),
      }}
      activity={activity}
      lesson={lesson}
      steps={assignment.steps.map(toStep)}
      progress={work.data ? toStudentProgress(assignment.id, work.data) : undefined}
      savedWords={
        work.data?.savedWordCount ? t("savedWordCount", { count: work.data.savedWordCount }) : undefined
      }
      pending={
        work.data ? undefined : <LessonQueryState error={work.error} onRetry={() => void work.refetch()} />
      }
      onClose={onClose}
    />
  );
}
