import { useTranslations } from "next-intl";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { WEAK_SENTENCE_MIN_STUDENTS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  weakSentences,
  type SentenceFigures,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";
import { PANEL_CLASS, WEAK_SENTENCES_SHOWN } from "./videoLessonDetail.constants";

const PERCENT = 100;

/** The sentences to teach again, or why none can be named yet. */
export function WeakSentencesPanel({
  lesson,
  figures,
}: {
  lesson: VideoLessonDraft;
  figures: readonly SentenceFigures[];
}) {
  const t = useTranslations("videoLessons.detail.weak");
  const weak = weakSentences(figures).slice(0, WEAK_SENTENCES_SHOWN);
  const hasEnough = figures.some((item) => item.practised >= WEAK_SENTENCE_MIN_STUDENTS);
  return (
    <section className={PANEL_CLASS} aria-labelledby="lesson-weak">
      <header className="border-b border-border px-4 py-3">
        <h2 id="lesson-weak" className="font-semibold">
          {t("title")}
        </h2>
        <p className="mt-0.5 text-xs text-fg-muted">{t("note")}</p>
      </header>
      {weak.length ? (
        <ol className="divide-y divide-border">
          {weak.map((item) => {
            const cue = lesson.cues[item.cueIndex];
            return cue ? (
              <li key={item.cueIndex} className="flex min-w-0 flex-col gap-2 px-4 py-3">
                <span className="flex min-w-0 items-start gap-3">
                  <span className="min-w-0 flex-1 font-medium break-words">{cue.text}</span>
                  <span className="shrink-0 font-mono text-xs text-fg-muted">{formatMs(cue.startMs)}</span>
                </span>
                <ProgressBar
                  value={Math.round((item.weak / item.practised) * PERCENT)}
                  label={t("share", { weak: item.weak, total: item.practised })}
                  isLabelHidden
                  variant="warning"
                />
                <span className="text-xs text-fg-muted">
                  {[
                    t("share", { weak: item.weak, total: item.practised }),
                    item.dictation === undefined
                      ? null
                      : t("dictation", { score: Math.round(item.dictation) }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </li>
            ) : null;
          })}
        </ol>
      ) : (
        <p className="px-4 py-6 text-sm text-fg-muted">
          {hasEnough ? t("none") : t("tooFew", { count: WEAK_SENTENCE_MIN_STUDENTS })}
        </p>
      )}
    </section>
  );
}
