"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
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
import type { Locale } from "@/i18n/routing";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatDate } from "@/shared/lib/format";
import { localWallClockToUtc, toLocalWallClock } from "@/shared/lib/wallClock";
import { MILLISECONDS_PER_DAY } from "@/entities/instructor/groups/teachingGroups.constants";
import {
  estimatedMinutes,
  quizCandidates,
  videoLessonErrorKey,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";

/** A week is the usual time a teacher gives for one lesson, up to the end of the evening. */
const DEFAULT_DAYS = 7;
const DEFAULT_DUE_TIME = "T23:00";
const DATE_LENGTH = 10;
/** Wide enough for classes beside the rest, so nothing hides under the fold on a laptop. */
const DIALOG_WIDTH = 800;
const DIALOG_MAX_HEIGHT = "88dvh";
const FIELD_ERROR = "error" as const;
const DUE_FORMAT = {
  weekday: "long",
  day: "numeric",
  month: "numeric",
  hour: "2-digit",
  minute: "2-digit",
} as const;
/** The field shows and edits the app's wall clock; the store keeps the UTC instant. */
const toInput = (value: string) => toLocalWallClock(value) as ISODateTimeString | undefined;
const fromInput = (value: string | null | undefined) => (value ? (localWallClockToUtc(value) ?? "") : "");
function defaultDue(now: string): string {
  const inAWeek = new Date(Date.parse(now) + DEFAULT_DAYS * MILLISECONDS_PER_DAY).toISOString();
  const day = toLocalWallClock(inAWeek)?.slice(0, DATE_LENGTH);
  return (day ? localWallClockToUtc(`${day}${DEFAULT_DUE_TIME}`) : undefined) ?? inAWeek;
}
const isStep = (value: string): value is VideoStep => VIDEO_STEP_ORDER.some((step) => step === value);

/** Give the lesson to one or more classes, with a window and the steps that count as finished. */
export function AssignVideoDialog({ lesson, onClose }: { lesson: VideoLesson; onClose: () => void }) {
  const t = useTranslations("videoLessons.assign"),
    tSteps = useTranslations("videoLessons.steps"),
    tErrors = useTranslations("videoLessons.errors");
  const preview = useInstructorPreview(),
    locale = useLocale() as Locale,
    showToast = useAppToast();
  const classes = preview.model.teachingCohorts.filter(
    (cohort) => cohort.instructorId === preview.userId && !cohort.personal.archived,
  );
  const [cohortIds, setCohortIds] = useState<string[]>(() =>
      classes.length === 1 ? classes.map((cohort) => cohort.id) : [],
    ),
    [opensAt, setOpensAt] = useState(preview.classNow),
    [dueAt, setDueAt] = useState(() => defaultDue(preview.classNow)),
    [steps, setSteps] = useState<string[]>([...VIDEO_STEP_ORDER]),
    [quizId, setQuizId] = useState<string | null>(null),
    [generation] = useState(preview.generation),
    [error, setError] = useState<InstructorError | null>(null);
  const quizzes = quizCandidates(preview.model, cohortIds);
  // A quiz chosen for other classes no longer reaches every student, so it drops out with them.
  const quiz = quizzes.find((session) => session.id === quizId);
  const examTitle = (assessmentId: string) =>
    preview.model.standaloneAssessments.find((exam) => exam.id === assessmentId)?.revisions.at(-1)?.title;
  // A student in two of the classes still gets one lesson.
  const students = new Set(
    classes
      .filter((cohort) => cohortIds.includes(cohort.id))
      .flatMap((cohort) => cohort.members.map((member) => member.id)),
  ).size;
  const chosenSteps = steps.filter(isStep);
  const isDueWrong = Boolean(opensAt && dueAt) && Date.parse(dueAt) <= Date.parse(opensAt);
  const close = (open: boolean) => {
    if (!open) onClose();
  };

  return (
    <Dialog isOpen onOpenChange={close} purpose="form" width={DIALOG_WIDTH} maxHeight={DIALOG_MAX_HEIGHT}>
      <DialogHeader title={t("title")} subtitle={lesson.title} onOpenChange={close} />
      <form
        className="flex min-w-0 flex-col px-4"
        onSubmit={(event) => {
          event.preventDefault();
          const result = preview.applyVideoLesson(
            {
              kind: VIDEO_LESSON_ACTIONS.ASSIGN,
              lessonId: lesson.id,
              cohortIds,
              opensAt,
              dueAt,
              steps: chosenSteps,
              ...(quiz ? { quizSessionId: quiz.id } : {}),
            },
            generation,
          );
          if (!result.ok) {
            setError(result.error);
            return;
          }
          showToast({ body: t("done", { students }) });
          onClose();
        }}
      >
        <div className="grid min-w-0 gap-x-8 gap-y-5 pt-2 pb-5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="min-w-0">
            {classes.length ? (
              <CheckboxList
                label={t("classes")}
                value={cohortIds}
                onChange={setCohortIds}
                isRequired
                hasDividers
              >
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
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <DateTimeInput
                label={t("opensAt")}
                value={toInput(opensAt)}
                onChange={(value) => setOpensAt(fromInput(value))}
              />
              <DateTimeInput
                label={t("dueAt")}
                value={toInput(dueAt)}
                status={isDueWrong ? { type: FIELD_ERROR, message: tErrors("duration") } : undefined}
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
                <CheckboxListItem key={step} value={step} label={tSteps(`${step}.title`)} />
              ))}
            </CheckboxList>
            <Selector
              label={t("quiz")}
              description={cohortIds.length ? t("quizNote") : t("quizPickClasses")}
              placeholder={t("quizNone")}
              options={quizzes.map((session) => ({
                value: session.id,
                label: session.settings.name,
                // A round is usually named after its exam: the second line only when it says more.
                description:
                  examTitle(session.assessmentId) === session.settings.name
                    ? undefined
                    : examTitle(session.assessmentId),
              }))}
              value={quiz?.id ?? null}
              onChange={(value: string | null) => setQuizId(value)}
              hasClear
              isDisabled={!quizzes.length}
              emptyText={t("quizEmpty")}
            />
          </div>
        </div>
        <div className="sticky -bottom-4 z-sticky -mx-4 -mb-4 flex flex-col gap-3 border-t border-border bg-surface px-4 pt-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-sm">
            <p aria-live="polite">
              {cohortIds.length && chosenSteps.length && dueAt && !isDueWrong
                ? t("outcome", {
                    sentences: lesson.keyCueIndexes.length,
                    students,
                    minutes: estimatedMinutes(lesson.keyCueIndexes.length, chosenSteps),
                    due: formatDate(dueAt, locale, DUE_FORMAT),
                  })
                : t("outcomeMissing")}
            </p>
            {error ? (
              <p role="alert" className="text-sm text-danger">
                {tErrors(videoLessonErrorKey(error))}
              </p>
            ) : null}
          </div>
          <span className="flex shrink-0 justify-end gap-2">
            <Button variant="secondary" label={t("cancel")} onClick={onClose} />
            <Button
              type="submit"
              variant="primary"
              label={t("submit")}
              isDisabled={!cohortIds.length || !chosenSteps.length || !opensAt || !dueAt || isDueWrong}
            />
          </span>
        </div>
      </form>
    </Dialog>
  );
}
