"use client";

import { useContext } from "react";
import { TranslationShownContext } from "../translation/TranslationShown";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { EXERCISE_KINDS } from "@/entities/learning/videoPractice/videoPractice.constants";
import type { CheckAnswer, ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import { BookmarkPlus, ChevronLeft, ChevronRight, Trash2 } from "@/ui/icons/lucide";
import { ExerciseView } from "../../practice/exercises/ExerciseView";
import type { SentenceAudio } from "../../practice/exercises/exercise.types";
import { formatMs } from "../shared/video.format";
import type { ReadingPiece } from "@/entities/learning/videoStudy/videoStudy.types";
import type { SavedSentence } from "./savedSentences";
import { LESSON_BLANKS_PER_SENTENCE, buildSentenceLesson } from "./sentenceLesson";

export type SavedSentencesPanelProps = {
  videoId: string;
  sentences: readonly SavedSentence[];
  audioOf: (sentence: SavedSentence) => SentenceAudio;
  /** How the sentence is read, from the transcript on screen. */
  piecesOf: (sentence: SavedSentence) => readonly ReadingPiece[] | undefined;
  /** Marks a fill-in answer; left out where the server holds no transcript to mark it against. */
  checkerFor: ((sentence: SavedSentence) => CheckAnswer) | undefined;
  onSeek: (startMs: number) => void;
  onRemove: (sentence: SavedSentence) => void;
  onAnswered: (sentence: SavedSentence, result: ExerciseResult) => void;
};

/**
 * The learner's own lesson: every saved sentence of this video becomes a fill-in-the-blank exercise
 * (one hidden word, the sentence's audio from the video), followed by the list of saved sentences.
 */
export function SavedSentencesPanel({
  videoId,
  sentences,
  audioOf,
  piecesOf,
  checkerFor,
  onSeek,
  onRemove,
  onAnswered,
}: SavedSentencesPanelProps) {
  const showsTranslation = useContext(TranslationShownContext);
  const t = useTranslations("videoStudy.saved");
  const lesson = useMemo(() => buildSentenceLesson(videoId, sentences), [videoId, sentences]);
  const [position, setPosition] = useState(0);
  const total = lesson.exercises.length;
  const current = Math.min(position, Math.max(total - 1, 0));
  const exercise = lesson.exercises[current];

  if (sentences.length === 0) {
    return (
      <EmptyState
        isCompact
        icon={<Icon icon={BookmarkPlus} size="lg" />}
        title={t("emptyTitle")}
        description={t("emptyDescription")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {exercise && checkerFor ? (
        <section aria-label={t("lessonLabel")} className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <ProgressBar label={t("progress")} isLabelHidden value={current + 1} max={total} />
            <span className="shrink-0 text-xs text-fg-muted tabular-nums">
              {t("position", { current: current + 1, total })}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <IconButton
              label={t("previous")}
              icon={<Icon icon={ChevronLeft} size="sm" />}
              variant="ghost"
              size="sm"
              isDisabled={current === 0}
              onClick={() => setPosition(current - 1)}
            />
            <span className="font-mono text-xs text-fg-subtle">
              {formatMs(exercise.sentence.startMs)} - {formatMs(exercise.sentence.endMs)}
            </span>
            <IconButton
              label={t("next")}
              icon={<Icon icon={ChevronRight} size="sm" />}
              variant="ghost"
              size="sm"
              isDisabled={current >= total - 1}
              onClick={() => setPosition(current + 1)}
            />
          </div>
          {showsTranslation && exercise.sentence.translation ? (
            <p className="rounded-card bg-surface-sunken px-3 py-2 text-sm text-fg-muted">
              {exercise.sentence.translation}
            </p>
          ) : null}
          <ExerciseView
            key={exercise.id}
            kind={EXERCISE_KINDS.CLOZE}
            blanks={LESSON_BLANKS_PER_SENTENCE}
            sentence={{ ...exercise.sentence, pieces: piecesOf(exercise.sentence) }}
            audio={audioOf(exercise.sentence)}
            check={checkerFor(exercise.sentence)}
            onResult={(result) => onAnswered(exercise.sentence, result)}
          />
        </section>
      ) : (
        <p className="text-sm text-fg-muted">{t(checkerFor ? "noExercise" : "needsTranscript")}</p>
      )}

      <section aria-label={t("listLabel")} className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-fg">{t("listTitle", { count: sentences.length })}</h3>
        <ul className="flex flex-col gap-1">
          {sentences.map((sentence) => (
            <li
              key={sentence.id}
              className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-start gap-2 rounded-card px-2 py-2 hover:bg-surface-hover"
            >
              <button
                type="button"
                onClick={() => onSeek(sentence.startMs)}
                aria-label={t("seekTo", { time: formatMs(sentence.startMs) })}
                className="rounded-control py-0.5 text-left font-mono text-xs text-fg-subtle hover:text-fg-brand focus-visible:outline-2 focus-visible:outline-ring"
              >
                {formatMs(sentence.startMs)}
              </button>
              <span className="min-w-0 text-sm text-fg">
                {sentence.text}
                {showsTranslation && sentence.translation ? (
                  <span className="block text-xs text-fg-muted">{sentence.translation}</span>
                ) : null}
              </span>
              <IconButton
                label={t("remove")}
                icon={<Icon icon={Trash2} size="sm" />}
                variant="ghost"
                size="sm"
                onClick={() => onRemove(sentence)}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
