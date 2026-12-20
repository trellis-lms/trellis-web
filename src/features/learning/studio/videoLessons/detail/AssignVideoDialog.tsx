"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxList, CheckboxListItem } from "@astryxdesign/core/CheckboxList";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import {
  VIDEO_LESSON_ACTIONS,
  VIDEO_STEP_ORDER,
  type VideoStep,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import { appWallClockToUtc, toAppWallClock } from "@/shared/lib/wallClock";
import { APP_TIME_ZONE } from "@/shared/constants/time";
import { MILLISECONDS_PER_DAY } from "@/entities/instructor/groups/teachingGroups.constants";
import {
  quizCandidates,
  videoLessonErrorKey,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";

/** A week is the usual time a teacher gives for one lesson. */
const DEFAULT_DAYS = 7;
/** The field shows and edits the app's wall clock; the store keeps the UTC instant. */
const toInput = (value: string) => toAppWallClock(value) as ISODateTimeString | undefined;
const fromInput = (value: string | null | undefined) => (value ? (appWallClockToUtc(value) ?? "") : "");
const isStep = (value: string): value is VideoStep => VIDEO_STEP_ORDER.some((step) => step === value);

/** Give the lesson to one or more classes, with a window and the steps that count as finished. */
export function AssignVideoDialog({ lesson, onClose }: { lesson: VideoLesson; onClose: () => void }) {
  const t = useTranslations("videoLessons.assign"),
    tSteps = useTranslations("videoLessons.steps"),
    tErrors = useTranslations("videoLessons.errors");
  const preview = useInstructorPreview();
  const classes = preview.model.teachingCohorts.filter(
    (cohort) => cohort.instructorId === preview.userId && !cohort.personal.archived,
  );
  const [cohortIds, setCohortIds] = useState<string[]>([]),
    [opensAt, setOpensAt] = useState(preview.classNow),
    [dueAt, setDueAt] = useState(() =>
      new Date(Date.parse(preview.classNow) + DEFAULT_DAYS * MILLISECONDS_PER_DAY).toISOString(),
    ),
    [steps, setSteps] = useState<string[]>([...VIDEO_STEP_ORDER]),
    [quizId, setQuizId] = useState<string | null>(null),
    [generation] = useState(preview.generation),
    [error, setError] = useState<InstructorError | null>(null);
  const quizzes = quizCandidates(preview.model, cohortIds);
  // A quiz chosen for other classes no longer reaches every student, so it drops out with them.
  const quiz = quizzes.find((session) => session.id === quizId);
  const examTitle = (assessmentId: string) =>
    preview.model.standaloneAssessments.find((exam) => exam.id === assessmentId)?.revisions.at(-1)?.title;
  const close = (open: boolean) => {
    if (!open) onClose();
  };

  return (
    <Dialog isOpen onOpenChange={close} purpose="form">
      <DialogHeader title={t("title")} onOpenChange={close} />
      <form
        className="flex min-w-0 flex-col gap-5 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          const result = preview.applyVideoLesson(
            {
              kind: VIDEO_LESSON_ACTIONS.ASSIGN,
              lessonId: lesson.id,
              cohortIds,
              opensAt,
              dueAt,
              timeZone: APP_TIME_ZONE,
              steps: steps.filter(isStep),
              ...(quiz ? { quizSessionId: quiz.id } : {}),
            },
            generation,
          );
          if (result.ok) onClose();
          else setError(result.error);
        }}
      >
        <p className="text-sm text-fg-muted">{t("description", { title: lesson.title })}</p>
        {classes.length ? (
          <CheckboxList label={t("classes")} value={cohortIds} onChange={setCohortIds} isRequired hasDividers>
            {classes.map((cohort) => (
              <CheckboxListItem
                key={cohort.id}
                value={cohort.id}
                label={cohort.name}
                description={t("students", { count: cohort.members.length })}
              />
            ))}
          </CheckboxList>
        ) : (
          <p className="text-sm text-fg-muted">{t("noClasses")}</p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <DateTimeInput
            label={t("opensAt")}
            value={toInput(opensAt)}
            onChange={(value) => setOpensAt(fromInput(value))}
          />
          <DateTimeInput
            label={t("dueAt")}
            value={toInput(dueAt)}
            onChange={(value) => setDueAt(fromInput(value))}
          />
        </div>
        <CheckboxList
          label={t("steps")}
          description={t("stepsNote")}
          value={steps}
          onChange={setSteps}
          isRequired
        >
          {VIDEO_STEP_ORDER.map((step) => (
            <CheckboxListItem
              key={step}
              value={step}
              label={tSteps(`${step}.title`)}
              description={tSteps(`${step}.note`)}
            />
          ))}
        </CheckboxList>
        <Selector
          label={t("quiz")}
          description={cohortIds.length ? t("quizNote") : t("quizPickClasses")}
          placeholder={t("quizNone")}
          options={quizzes.map((session) => ({
            value: session.id,
            label: session.settings.name,
            description: examTitle(session.assessmentId),
          }))}
          value={quiz?.id ?? null}
          onChange={(value: string | null) => setQuizId(value)}
          hasClear
          isDisabled={!quizzes.length}
          emptyText={t("quizEmpty")}
        />
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {tErrors(videoLessonErrorKey(error))}
          </p>
        ) : null}
        <span className="flex justify-end gap-2">
          <Button variant="secondary" label={t("cancel")} onClick={onClose} />
          <Button
            type="submit"
            variant="primary"
            label={t("submit")}
            isDisabled={!cohortIds.length || !steps.length}
          />
        </span>
      </form>
    </Dialog>
  );
}
