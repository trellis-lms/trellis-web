"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ROSTER_STATUSES } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  toLessonDraft,
  toQuizStanding,
  toRosterStatus,
  toStep,
} from "@/entities/videoLessons/videoLessons.mappers";
import { useRemindVideoAssignment, useVideoAssignment } from "@/entities/videoLessons/videoLessons.queries";
import { dictationMean, toSentenceFigures } from "@/entities/videoLessons/videoLessons.report";
import type { RosterStudentDto, VideoAssignmentDto } from "@/entities/videoLessons/videoLessons.types";
import type { Locale } from "@/i18n/routing";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { RemindDialog } from "../../shared/reminders/RemindDialog";
import { AssignmentReport } from "../detail/AssignmentReport";
import { RosterView } from "../detail/RosterView";
import { REMINDED_STATUSES } from "../detail/videoLessonDetail.constants";
import { LessonQueryState } from "./LessonQueryState";
import { LiveStudentDrawer } from "./LiveStudentDrawer";
import { useLessonErrorText } from "./useLessonErrorText";

type Props = {
  assignment: VideoAssignmentDto;
  assignments: readonly VideoAssignmentDto[];
  onPick: (id: string) => void;
};

const toChoice = ({ id, dueAt, classes }: VideoAssignmentDto) => ({
  id,
  dueAt,
  classNames: classes.map((item) => item.name),
});

/** How the classes of one assignment are doing, with the reminder to those who are behind. */
export function LiveAssignmentReport({ assignment, assignments, onPick }: Props) {
  const t = useTranslations("videoLessons.detail"),
    tLive = useTranslations("videoLessons.live"),
    tRemind = useTranslations("teaching.remind"),
    locale = useLocale() as Locale,
    errorText = useLessonErrorText();
  const detail = useVideoAssignment(assignment.id);
  const remind = useRemindVideoAssignment(),
    attempt = useAttemptKey(`video-assignment:remind:${assignment.id}`);
  const [openId, setOpenId] = useState<string | null>(null),
    [isReminding, setReminding] = useState(false),
    [now] = useState(() => new Date().toISOString());
  if (!detail.data) return <LessonQueryState error={detail.error} onRetry={() => void detail.refetch()} />;

  const { content, students, reminders } = detail.data;
  const lesson = toLessonDraft(content);
  const sentences = toSentenceFigures(detail.data.sentences);
  const nameOf = (student: RosterStudentDto) => student.name ?? tLive("someone");
  // Nobody can work on it before it opens, and a former member no longer receives anything.
  const isOpen = Date.parse(assignment.opensAt) <= Date.parse(now);
  const toRemind = students.filter(
    (student) => isOpen && !student.formerMember && REMINDED_STATUSES.has(toRosterStatus(student.status)),
  );
  const open = students.find((student) => student.studentId === openId);
  const noteOf = (student: RosterStudentDto) =>
    [
      student.formerMember ? t("formerMember") : assignment.classes.length > 1 ? student.className : "",
      student.finishedAt
        ? t("finishedOn", { date: formatDate(student.finishedAt, locale) })
        : t(toRosterStatus(student.status) === ROSTER_STATUSES.NOT_STARTED ? "notOpened" : "startedNote"),
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <>
      <AssignmentReport
        assignment={{
          ...toChoice(assignment),
          opensAt: assignment.opensAt,
          steps: assignment.steps.map(toStep),
        }}
        choices={assignments.map(toChoice)}
        onPick={onPick}
        now={now}
        lesson={lesson}
        figures={{
          completed: assignment.completed,
          students: assignment.students,
          working: students.filter((item) => toRosterStatus(item.status) === ROSTER_STATUSES.STARTED).length,
          toRemind: toRemind.length,
          dictation: dictationMean(sentences),
        }}
        sentences={sentences}
        roster={
          <RosterView
            columns={[{ key: "steps", label: t("stepsColumn") }]}
            rows={students.map((student) => ({
              id: student.studentId,
              name: nameOf(student),
              note: noteOf(student),
              status: toRosterStatus(student.status),
              quiz: toQuizStanding(student.quiz),
              figures: [`${student.stepsDone}/${assignment.steps.length}`],
              isUntouched: !student.stepsDone,
            }))}
            quiz={assignment.quiz ? { id: assignment.quiz.roundId, name: assignment.quiz.name } : undefined}
            remindCount={toRemind.length}
            onRemind={() => setReminding(true)}
            onOpen={setOpenId}
          />
        }
      />
      {open ? (
        <LiveStudentDrawer
          assignment={assignment}
          student={{ ...open, name: nameOf(open) }}
          activity={noteOf(open)}
          lesson={lesson}
          onClose={() => setOpenId(null)}
        />
      ) : null}
      {isReminding ? (
        <RemindDialog
          students={toRemind.map((student) => ({ id: student.studentId, name: nameOf(student) }))}
          message={tRemind("lessonMessage", {
            title: lesson.title,
            due: formatDateTime(assignment.dueAt, locale),
          })}
          sent={reminders.map(({ text, sentAt }) => ({ text, at: sentAt, studentIds: [] }))}
          onSend={async (body) => {
            try {
              await remind.mutateAsync({ id: assignment.id, body, key: attempt.current() });
              attempt.settle(true);
              return { ok: true };
            } catch (error) {
              attempt.settle(!isOutcomeUnknown(error));
              return { ok: false, reason: errorText(error) };
            }
          }}
          onClose={() => setReminding(false)}
        />
      ) : null}
    </>
  );
}
