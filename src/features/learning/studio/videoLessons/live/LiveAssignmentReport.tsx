"use client";
import { useDeferredValue, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ROSTER_STATUSES } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  toLessonDraft,
  toQuizStanding,
  toRosterStatus,
  toStep,
} from "@/entities/videoLessons/videoLessons.mappers";
import {
  useAssignmentStudents,
  useRemindVideoAssignment,
  useVideoAssignment,
} from "@/entities/videoLessons/videoLessons.queries";
import { dictationMean, toSentenceFigures } from "@/entities/videoLessons/videoLessons.report";
import type {
  RosterQuery,
  RosterStudentDto,
  VideoAssignmentDto,
} from "@/entities/videoLessons/videoLessons.types";
import type { Locale } from "@/i18n/routing";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { RemindDialog } from "../../shared/reminders/RemindDialog";
import { AssignmentReport } from "../detail/AssignmentReport";
import { LiveAssignmentActions } from "./LiveAssignmentActions";
import { RosterView } from "../detail/RosterView";
import { LessonQueryState } from "./LessonQueryState";
import { LiveStudentDrawer } from "./LiveStudentDrawer";
import { RosterFilters } from "./RosterFilters";
import { useLessonErrorText } from "./useLessonErrorText";

type Props = {
  assignment: VideoAssignmentDto;
  assignments: readonly VideoAssignmentDto[];
  onPick: (id: string) => void;
};

const toChoice = ({ id, dueAt, classes, cancelledAt }: VideoAssignmentDto) => ({
  id,
  dueAt,
  isCancelled: Boolean(cancelledAt),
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
  const [query, setQuery] = useState<RosterQuery>({});
  const deferredQ = useDeferredValue(query.q?.trim());
  const shownQuery = { q: deferredQ, status: query.status };
  const students = useAssignmentStudents(assignment.id, shownQuery);
  const { items: rows, ...pager } = useCursorPages(students, shownQuery);
  const remind = useRemindVideoAssignment(),
    attempt = useAttemptKey(`video-assignment:remind:${assignment.id}`);
  const [openId, setOpenId] = useState<string | null>(null),
    [isReminding, setReminding] = useState(false),
    [now] = useState(() => new Date().toISOString());
  if (!detail.data) return <LessonQueryState error={detail.error} onRetry={() => void detail.refetch()} />;

  const { content, reminders, rosterCounts } = detail.data;
  const lesson = toLessonDraft(content);
  const sentences = toSentenceFigures(detail.data.sentences);
  const nameOf = (student: RosterStudentDto) => student.name ?? tLive("someone");
  // Nobody can work on it before it opens; the server counts who else a reminder reaches.
  const isOpen = Date.parse(assignment.opensAt) <= Date.parse(now);
  // An assignment of archived classes only is history: nothing changes and nobody is reminded.
  const isChangeable = !assignment.cancelledAt && !assignment.classes.every((item) => item.archived);
  const toRemind = isOpen && isChangeable ? rosterCounts.remindable : 0;
  const page = rows ?? [];
  const open = page.find((student) => student.studentId === openId);
  const isFiltered = Boolean(shownQuery.q || shownQuery.status);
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
        actions={isChangeable ? <LiveAssignmentActions assignment={assignment} /> : undefined}
        onPick={onPick}
        now={now}
        lesson={lesson}
        figures={{
          completed: assignment.completed,
          students: assignment.students,
          working: rosterCounts.started,
          toRemind,
          dictation: dictationMean(sentences),
        }}
        sentences={sentences}
        roster={
          <RosterView
            columns={[{ key: "steps", label: t("stepsColumn") }]}
            total={rosterCounts.total}
            toolbar={<RosterFilters query={query} counts={rosterCounts} onChange={setQuery} />}
            pager={pager}
            emptyText={
              students.isPending
                ? tLive("loading")
                : !rows
                  ? tLive("loadFailed")
                  : isFiltered
                    ? t("rosterFilters.noMatch")
                    : undefined
            }
            rows={page.map((student) => ({
              id: student.studentId,
              name: nameOf(student),
              note: noteOf(student),
              status: toRosterStatus(student.status),
              quiz: toQuizStanding(student.quiz),
              figures: [`${student.stepsDone}/${assignment.steps.length}`],
              isUntouched: !student.stepsDone,
            }))}
            quiz={assignment.quiz ? { id: assignment.quiz.roundId, name: assignment.quiz.name } : undefined}
            remindCount={toRemind}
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
          recipients={toRemind}
          message={tRemind("lessonMessage", {
            title: lesson.title,
            due: formatDateTime(assignment.dueAt, locale),
          })}
          sent={reminders.map(({ text, sentAt }) => ({ text, at: sentAt, studentIds: [] }))}
          onSend={async (body: { text: string }) => {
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
