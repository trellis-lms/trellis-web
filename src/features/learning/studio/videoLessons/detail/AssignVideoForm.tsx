"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxList, CheckboxListItem } from "@astryxdesign/core/CheckboxList";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Selector } from "@astryxdesign/core/Selector";
import { VIDEO_STEP_ORDER, type VideoStep } from "@/entities/instructor/videoLessons/videoLessons.constants";
import type { Locale } from "@/i18n/routing";
import { formatDate } from "@/shared/lib/format";
import { localWallClockToUtc, toLocalWallClock } from "@/shared/lib/wallClock";
import { MILLISECONDS_PER_DAY } from "@/entities/instructor/groups/teachingGroups.constants";
import { estimatedMinutes } from "@/entities/instructor/videoLessons/videoLessons.selectors";

/** A week is the usual time a teacher gives for one lesson, up to the end of the evening. */
const DEFAULT_DAYS = 7;
const DEFAULT_DUE_TIME = "T23:00";
const DATE_LENGTH = 10;
/** Wide enough for classes beside the rest, so nothing hides under the fold on a laptop. */
const DIALOG_WIDTH = 800;
const DIALOG_MAX_HEIGHT = "88dvh";
const SKELETON_HEIGHT = 160;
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

export type AssignValues = {
  classIds: string[];
  opensAt: string;
  dueAt: string;
  steps: VideoStep[];
  quizId: string | undefined;
};
export type AssignQuiz = { id: string; name: string; note?: string | undefined };

type Props = {
  title: string;
  keySentenceCount: number;
  classes: readonly { id: string; name: string; students: number }[];
  /** The classes are still on their way. */
  isLoadingClasses?: boolean;
  /** Students the chosen classes reach. */
  countStudents: (classIds: readonly string[]) => number;
  /** Exam rounds that reach every student of the chosen classes. */
  quizzesFor: (classIds: readonly string[]) => readonly AssignQuiz[];
  now: string;
  error: string | null;
  isSending?: boolean;
  onSubmit: (values: AssignValues) => void;
  onClose: () => void;
};

/** Give the lesson to one or more classes, with a window and the steps that count as finished. */
export function AssignVideoForm({
  title,
  keySentenceCount,
  classes,
  isLoadingClasses = false,
  countStudents,
  quizzesFor,
  now,
  error,
  isSending = false,
  onSubmit,
  onClose,
}: Props) {
  const t = useTranslations("videoLessons.assign"),
    tSteps = useTranslations("videoLessons.steps"),
    tErrors = useTranslations("videoLessons.errors"),
    locale = useLocale() as Locale;
  const [picked, setPicked] = useState<string[] | null>(null),
    [opensAt, setOpensAt] = useState(now),
    [dueAt, setDueAt] = useState(() => defaultDue(now)),
    [steps, setSteps] = useState<string[]>([...VIDEO_STEP_ORDER]),
    [quizId, setQuizId] = useState<string | null>(null);
  // The only class is the obvious choice, until the teacher says otherwise.
  const classIds = picked ?? (classes.length === 1 ? classes.map((item) => item.id) : []);
  const quizzes = quizzesFor(classIds);
  // A quiz chosen for other classes no longer reaches every student, so it drops out with them.
  const quiz = quizzes.find((item) => item.id === quizId);
  const students = countStudents(classIds);
  const chosenSteps = steps.filter(isStep);
  const isDueWrong = Boolean(opensAt && dueAt) && Date.parse(dueAt) <= Date.parse(opensAt);
  const close = (open: boolean) => {
    if (!open) onClose();
  };

  return (
    <Dialog isOpen onOpenChange={close} purpose="form" width={DIALOG_WIDTH} maxHeight={DIALOG_MAX_HEIGHT}>
      <DialogHeader title={t("title")} subtitle={title} onOpenChange={close} />
      <form
        className="flex min-w-0 flex-col px-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit({ classIds, opensAt, dueAt, steps: chosenSteps, quizId: quiz?.id });
        }}
      >
        <div className="grid min-w-0 gap-x-8 gap-y-5 pt-2 pb-5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="min-w-0">
            {isLoadingClasses ? (
              <Skeleton height={SKELETON_HEIGHT} />
            ) : classes.length ? (
              <CheckboxList label={t("classes")} value={classIds} onChange={setPicked} isRequired hasDividers>
                {classes.map((item) => (
                  <CheckboxListItem
                    key={item.id}
                    value={item.id}
                    label={item.name}
                    description={t("students", { count: item.students })}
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
              description={classIds.length ? t("quizNote") : t("quizPickClasses")}
              placeholder={t("quizNone")}
              options={quizzes.map((item) => ({ value: item.id, label: item.name, description: item.note }))}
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
              {classIds.length && chosenSteps.length && dueAt && !isDueWrong
                ? t("outcome", {
                    sentences: keySentenceCount,
                    students,
                    minutes: estimatedMinutes(keySentenceCount, chosenSteps),
                    due: formatDate(dueAt, locale, DUE_FORMAT),
                  })
                : t("outcomeMissing")}
            </p>
            {error ? (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            ) : null}
          </div>
          <span className="flex shrink-0 justify-end gap-2">
            <Button variant="secondary" label={t("cancel")} onClick={onClose} />
            <Button
              type="submit"
              variant="primary"
              label={t("submit")}
              isLoading={isSending}
              isDisabled={!classIds.length || !chosenSteps.length || !opensAt || !dueAt || isDueWrong}
            />
          </span>
        </div>
      </form>
    </Dialog>
  );
}
