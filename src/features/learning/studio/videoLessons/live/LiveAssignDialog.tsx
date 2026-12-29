"use client";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useClasses } from "@/entities/classes/classes.queries";
import { ROUND_AUDIENCES, ROUND_STATES } from "@/entities/examRounds/examRounds.constants";
import { useRounds } from "@/entities/examRounds/examRounds.queries";
import { toWireStep } from "@/entities/videoLessons/videoLessons.mappers";
import { useAssignVideoLesson } from "@/entities/videoLessons/videoLessons.queries";
import { useAllPages } from "@/shared/hooks/useAllPages";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { AssignVideoForm, type AssignQuiz, type AssignValues } from "../detail/AssignVideoForm";
import { useLessonErrorText } from "./useLessonErrorText";

type Props = { lessonId: string; title: string; keySentenceCount: number; onClose: () => void };

/** The assign form over the teacher's classes and the exam rounds that are open or about to open. */
export function LiveAssignDialog({ lessonId, title, keySentenceCount, onClose }: Props) {
  const t = useTranslations("videoLessons.assign"),
    errorText = useLessonErrorText(),
    showToast = useAppToast();
  // A lesson may end with an exam; with exams off there is none to offer.
  const isExamsOpen = useIsAreaOpen(AREA_SWITCHES.EXAMS);
  const classes = useClasses({ archived: false }),
    openRounds = useRounds({ state: ROUND_STATES.OPEN }, { enabled: isExamsOpen }),
    comingRounds = useRounds({ state: ROUND_STATES.SCHEDULED }, { enabled: isExamsOpen });
  useAllPages(classes);
  useAllPages(openRounds);
  useAllPages(comingRounds);
  const assign = useAssignVideoLesson(),
    attempt = useAttemptKey(`video-lesson:assign:${lessonId}`);
  const [now] = useState(() => new Date().toISOString());
  const items = classes.data?.pages.flatMap((page) => page.items) ?? [];
  const rounds = [openRounds, comingRounds].flatMap(
    (query) => query.data?.pages.flatMap((page) => page.items) ?? [],
  );

  const countStudents = (classIds: readonly string[]) =>
    items
      .filter((item) => classIds.includes(item.id))
      .reduce((sum, item) => sum + (item.studentCount ?? 0), 0);
  // The exam must reach every chosen class, or some students could never finish the lesson.
  const quizzesFor = (classIds: readonly string[]): AssignQuiz[] =>
    classIds.length
      ? rounds
          .filter(
            (round) =>
              round.audience === ROUND_AUDIENCES.CLASSES &&
              classIds.every((id) => round.classes.some((item) => item.id === id)),
          )
          .map(({ id, name, exam }) => ({ id, name, note: exam.title === name ? undefined : exam.title }))
      : [];

  function submit({ steps, quizId, ...values }: AssignValues) {
    assign.mutate(
      {
        lessonId,
        body: { ...values, steps: steps.map(toWireStep), ...(quizId ? { quizRoundId: quizId } : {}) },
        key: attempt.current(),
      },
      {
        onSuccess: (assignment) => {
          attempt.settle(true);
          showToast({ body: t("done", { students: assignment.students }) });
          onClose();
        },
        onError: (error) => attempt.settle(!isOutcomeUnknown(error)),
      },
    );
  }

  return (
    <AssignVideoForm
      title={title}
      keySentenceCount={keySentenceCount}
      classes={items.map(({ id, name, studentCount }) => ({ id, name, students: studentCount ?? 0 }))}
      isLoadingClasses={classes.isPending}
      countStudents={countStudents}
      quizzesFor={quizzesFor}
      now={now}
      error={assign.error ? errorText(assign.error) : classes.error ? errorText(classes.error) : null}
      isSending={assign.isPending}
      onSubmit={submit}
      onClose={onClose}
    />
  );
}
