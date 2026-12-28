"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { dictationAverage, isSentenceWeak } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLessonDraft, VideoProgress } from "@/entities/instructor/videoLessons/videoLessons.types";
import { SELF_RATINGS } from "@/entities/learning/videoStudy/videoStudy.constants";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { ChevronRight, CircleAlert, CircleCheck, FileText, RotateCcw } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { LessonWords } from "./LessonWords";
import { ACTION_BAR_CLASS, PANEL_CLASS, RATING_BADGES } from "./videoLessonWork.constants";

const NO_VALUE = "–";
const RATING_COUNT = 3;
/** As many as fit beside the video; the rest are one press away in the words tab. */
const WORDS_SHOWN = 4;

type Props = {
  lesson: VideoLessonDraft;
  progress: VideoProgress | undefined;
  /** The exam without this student's paper, or undefined when there is none. */
  quiz: { id: string; name: string } | undefined;
  /** That exam is over, so it can no longer be handed in. */
  isQuizMissed: boolean;
  /** Opens the first sentence worth another go, at its position in the lesson. */
  onRedo: (position: number) => void;
  onToggleWord: ((wordId: string) => void) | undefined;
  onOpenWords: () => void;
};

/** What the student got done, which sentences come back in Review, and the one thing to do next. */
export function LessonFinished({
  lesson,
  progress,
  quiz,
  isQuizMissed,
  onRedo,
  onToggleWord,
  onOpenWords,
}: Props) {
  const t = useTranslations("videoLessons.student.finished"),
    tRatings = useTranslations("videoStudy.shadowing.ratings");
  const savedIds = progress?.savedWordIds ?? [];
  // Words not kept yet come first. Decided once, so a row does not jump away when it is saved.
  const [words] = useState(() =>
    lesson.vocabulary
      .toSorted((a, b) => Number(savedIds.includes(a.id)) - Number(savedIds.includes(b.id)))
      .slice(0, WORDS_SHOWN),
  );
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
    { label: t("dictation"), value: average === undefined ? NO_VALUE : `${Math.round(average)}%` },
    ...(lesson.vocabulary.length
      ? [{ label: t("words"), value: `${savedIds.length}/${lesson.vocabulary.length}` }]
      : []),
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
            {quiz ? t(isQuizMissed ? "noteQuizMissed" : "noteQuiz", { name: quiz.name }) : t("note")}
          </p>
        </div>
      </header>
      <dl className="grid grid-cols-6 gap-2 p-4 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
        {figures.map((figure, index) => (
          <div
            key={figure.label}
            className={cn(
              "flex flex-col-reverse items-center rounded-control bg-surface-sunken px-2 py-3 text-center sm:col-span-1",
              // On a phone: the three ratings in one row, the totals filling the next.
              index < RATING_COUNT
                ? "col-span-2"
                : figures.length - RATING_COUNT > 1
                  ? "col-span-3"
                  : "col-span-6",
            )}
          >
            <dt className="mt-1 text-xs text-fg-muted">{figure.label}</dt>
            <dd className="text-xl leading-none font-semibold tabular-nums">{figure.value}</dd>
          </div>
        ))}
      </dl>
      <div className={cn("px-4", weak.length === 0 && "pb-4")}>
        <h3 className="text-sm font-semibold">
          {weak.length ? t("reviewTitle", { count: weak.length }) : t("allGood")}
        </h3>
        {weak.length ? (
          <>
            <p className="mt-1 text-sm text-fg-muted">{t("reviewNote")}</p>
            <ul className="-mx-4 mt-2 divide-y divide-border border-t border-border">
              {weak.map(({ cueIndex, position }) => {
                const spoken = progress?.spoken[String(cueIndex)];
                const written = progress?.written[String(cueIndex)];
                return (
                  <li key={cueIndex}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors duration-fast hover:bg-surface-hover"
                      onClick={() => onRedo(position)}
                    >
                      <span className="min-w-0 flex-1 break-words">{lesson.cues[cueIndex]?.text}</span>
                      {spoken ? (
                        <Badge variant={RATING_BADGES[spoken.rating]} label={tRatings(spoken.rating)} />
                      ) : null}
                      {written ? (
                        <span className="text-xs font-semibold tabular-nums">{written.best}%</span>
                      ) : null}
                      <Icon icon={ChevronRight} size="sm" color="secondary" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}
      </div>
      {words.length ? (
        <LessonWords
          className="rounded-none border-x-0 border-b-0"
          title={t("wordsTitle")}
          words={words}
          language={lesson.language}
          savedIds={savedIds}
          onToggle={onToggleWord}
        />
      ) : null}
      {lesson.vocabulary.length > WORDS_SHOWN ? (
        <div className="border-t border-border px-4 py-2 text-center">
          <Button
            size="sm"
            variant="ghost"
            label={t("allWords", { count: lesson.vocabulary.length })}
            onClick={onOpenWords}
          />
        </div>
      ) : null}
      <div className={ACTION_BAR_CLASS}>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          {quiz && !isQuizMissed ? (
            <Button
              variant="primary"
              className="sm:min-w-56"
              icon={<Icon icon={FileText} size="sm" />}
              label={t("openQuiz")}
              href={LEARNING_ROUTES.assignment(quiz.id)}
            />
          ) : (
            <Button
              variant="primary"
              className="sm:min-w-56"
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
