import { useTranslations } from "next-intl";
import type { SentenceFigures } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";
import { cn } from "@/ui/lib/cn";
import { PANEL_CLASS } from "./videoLessonDetail.constants";

type SentencesProps = {
  lesson: VideoLessonDraft;
  /** Absent while the lesson has not been given to a class: the content reads alone. */
  figures?: readonly SentenceFigures[];
  className?: string;
};

/** The key sentences, with how the class did on them once there is a class. */
export function LessonSentences({ lesson, figures, className }: SentencesProps) {
  const t = useTranslations("videoLessons.detail");
  return (
    <section className={cn(PANEL_CLASS, className)} aria-labelledby="lesson-sentences">
      <h2 id="lesson-sentences" className="border-b border-border px-4 py-3 font-semibold">
        {t("sentencesTitle")}
      </h2>
      <ol className="divide-y divide-border">
        {lesson.keyCueIndexes.map((cueIndex, order) => {
          const cue = lesson.cues[cueIndex];
          const figure = figures?.find((item) => item.cueIndex === cueIndex);
          return cue ? (
            <li key={cueIndex} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-x-2 px-4 py-3">
              <span className="text-sm text-fg-muted tabular-nums">{order + 1}</span>
              <span className="min-w-0 text-sm font-medium break-words">{cue.text}</span>
              <span className="font-mono text-xs text-fg-muted">{formatMs(cue.startMs)}</span>
              <span className="col-start-2 min-w-0 text-xs break-words text-fg-muted">
                {lesson.translations[cueIndex]}
              </span>
              {figure ? (
                <span className="col-start-2 mt-1 text-xs text-fg-muted">
                  {[
                    t("sentence.practised", { count: figure.practised }),
                    figure.hard ? t("sentence.hard", { count: figure.hard }) : null,
                    figure.dictation === undefined
                      ? null
                      : t("dictation", { score: Math.round(figure.dictation) }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              ) : null}
            </li>
          ) : null;
        })}
      </ol>
    </section>
  );
}

type WordsProps = {
  lesson: VideoLessonDraft;
  /** How many students of the assignment saved each word, by word id. */
  savedCounts?: ReadonlyMap<string, number> | undefined;
  className?: string;
};

/** The words to learn, with how many students saved each once there is a class. */
export function LessonVocabulary({ lesson, savedCounts, className }: WordsProps) {
  const t = useTranslations("videoLessons.detail");
  return (
    <section className={cn(PANEL_CLASS, className)} aria-labelledby="lesson-words">
      <h2 id="lesson-words" className="border-b border-border px-4 py-3 font-semibold">
        {t("wordsTitle")}
      </h2>
      {lesson.vocabulary.length ? (
        <ul className="divide-y divide-border">
          {lesson.vocabulary.map((word) => (
            <li key={word.id} className="flex min-w-0 items-start gap-3 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm break-words">
                  <span className="font-semibold">{word.word}</span>
                  <span className="text-fg-muted"> · {word.meaning}</span>
                </span>
                <span className="mt-1 block text-xs break-words text-fg-muted">{word.sentence}</span>
              </span>
              {savedCounts ? (
                <span className="shrink-0 text-xs text-fg-muted">
                  {t("wordSaved", { count: savedCounts.get(word.id) ?? 0 })}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-6 text-sm text-fg-muted">{t("noWords")}</p>
      )}
    </section>
  );
}
