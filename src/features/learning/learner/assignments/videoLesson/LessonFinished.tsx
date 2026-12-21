"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import { dictationAverage, isSentenceWeak } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLesson, VideoProgress } from "@/entities/instructor/videoLessons/videoLessons.types";
import { SELF_RATINGS } from "@/entities/learning/videoStudy/videoStudy.constants";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { CircleAlert, CircleCheck, FileText, RotateCcw } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { ACTION_BAR_CLASS, PANEL_CLASS } from "./videoLessonWork.constants";

const RATING_COUNT = 3;

type Props = {
  lesson: VideoLesson;
  progress: VideoProgress | undefined;
  /** The exam without this student's paper, or undefined when there is none. */
  quiz: AssessmentSession | undefined;
  /** That exam is over, so it can no longer be handed in. */
  isQuizMissed: boolean;
  /** Opens the first sentence worth another go, at its position in the lesson. */
  onRedo: (position: number) => void;
};

/** What the student got done, which sentences come back in Review, and the one thing to do next. */
export function LessonFinished({ lesson, progress, quiz, isQuizMissed, onRedo }: Props) {
  const t = useTranslations("videoLessons.student.finished"),
    tRatings = useTranslations("videoStudy.shadowing.ratings");
  const average = dictationAverage(progress);
  const ratings = Object.values(progress?.spoken ?? {}).map((item) => item.rating);
  const weak = lesson.keyCueIndexes.flatMap((cueIndex, position) =>
    isSentenceWeak(cueIndex, progress) ? [{ cueIndex, position }] : [],
  );
  const figures = [
    ...[SELF_RATINGS.GOOD, SELF_RATINGS.OK, SELF_RATINGS.HARD].map((rating) => ({
      label: tRatings(rating),
      value: String(ratings.filter((item) => item === rating).length),
    })),
    { label: t("dictation"), value: average === undefined ? "0%" : `${Math.round(average)}%` },
    { label: t("words"), value: String(progress?.savedWordIds.length ?? 0) },
  ];
  return (
    <section className={cn(PANEL_CLASS, "flex flex-col")} aria-labelledby="lesson-finished">
      <header
        className={`flex items-start gap-3 rounded-t-card ${isQuizMissed ? "bg-warning-subtle" : "bg-success-subtle"} px-4 py-4`}
      >
        <Icon
          icon={isQuizMissed ? CircleAlert : CircleCheck}
          size="md"
          color={isQuizMissed ? "warning" : "success"}
        />
        <div className="min-w-0">
          <h2 id="lesson-finished" className="font-semibold">
            {t(quiz ? "titleQuiz" : "title")}
          </h2>
          <p className="mt-1 text-sm">
            {quiz ? t(isQuizMissed ? "noteQuizMissed" : "noteQuiz", { name: quiz.settings.name }) : t("note")}
          </p>
        </div>
      </header>
      <dl className="grid grid-cols-6 gap-2 p-4 sm:grid-cols-5">
        {figures.map((figure, index) => (
          <div
            key={figure.label}
            className={cn(
              "flex flex-col-reverse items-center rounded-control bg-surface-sunken px-2 py-3 text-center sm:col-span-1",
              // On a phone: the three ratings in one row, the two totals filling the next.
              index < RATING_COUNT ? "col-span-2" : "col-span-3",
            )}
          >
            <dt className="mt-1 text-xs text-fg-muted">{figure.label}</dt>
            <dd className="text-xl leading-none font-semibold tabular-nums">{figure.value}</dd>
          </div>
        ))}
      </dl>
      <div className="px-4 pb-4">
        <h3 className="text-sm font-semibold">
          {weak.length ? t("reviewTitle", { count: weak.length }) : t("allGood")}
        </h3>
        {weak.length ? (
          <>
            <p className="mt-1 text-sm text-fg-muted">{t("reviewNote")}</p>
            <ul className="mt-2 divide-y divide-border">
              {weak.map(({ cueIndex }) => (
                <li key={cueIndex} className="py-2 text-sm break-words">
                  {lesson.cues[cueIndex]?.text}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
      <div className={ACTION_BAR_CLASS}>
        <div className="flex flex-col gap-2 sm:flex-row">
          {quiz && !isQuizMissed ? (
            <Button
              variant="primary"
              className="sm:flex-1"
              icon={<Icon icon={FileText} size="sm" />}
              label={t("openQuiz")}
              href={LEARNING_ROUTES.assignment(quiz.id)}
            />
          ) : (
            <Button
              variant="primary"
              className="sm:flex-1"
              label={t("toAssignments")}
              href={LEARNING_ROUTES.assignments}
            />
          )}
          {weak[0] ? (
            <Button
              variant="secondary"
              icon={<Icon icon={RotateCcw} size="sm" />}
              label={t("redo")}
              onClick={() => onRedo(weak[0]?.position ?? 0)}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
