"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { EXERCISE_KINDS } from "@/entities/learning/videoPractice/videoPractice.constants";
import type { ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { ExerciseView } from "@/features/learning/learner/practice/exercises/ExerciseView";
import { ArrowRight, RotateCcw } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { SentenceTools } from "./SentenceTools";
import type { LessonAudio } from "./useLessonAudio";
import { ACTION_BAR_CLASS, PANEL_CLASS } from "./videoLessonWork.constants";

type Props = {
  lesson: VideoLessonDraft;
  cueIndex: number;
  cue: TranscriptSegment;
  position: number;
  audio: LessonAudio;
  onWritten: (result: ExerciseResult) => void;
  onNext: () => void;
};

/** One sentence by ear: write it, see what was missed, try again or go on. Remount per sentence. */
export function WritePanel({ lesson, cueIndex, cue, position, audio, onWritten, onNext }: Props) {
  const t = useTranslations("videoLessons.student");
  const [attempt, setAttempt] = useState(0);
  const [isMarked, setMarked] = useState(false);
  return (
    <section className={cn(PANEL_CLASS, "flex flex-col")} aria-label={t("write.title")}>
      <SentenceTools position={position} total={lesson.keyCueIndexes.length} audio={audio} />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-4 p-4 sm:px-6 sm:py-5">
        <ExerciseView
          key={attempt}
          kind={EXERCISE_KINDS.DICTATION}
          sentence={{ ...cue, language: lesson.language, pieces: cue.pieces }}
          audio={{ play: (plays) => audio.play(cue, plays), rate: audio.rate }}
          onResult={(result) => {
            setMarked(true);
            onWritten(result);
          }}
        />
        {isMarked && lesson.translations[cueIndex] ? (
          <p className="text-sm break-words text-fg-muted">{lesson.translations[cueIndex]}</p>
        ) : null}
      </div>
      {isMarked ? (
        <div className={ACTION_BAR_CLASS}>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              variant="secondary"
              icon={<Icon icon={RotateCcw} size="sm" />}
              label={t("write.again")}
              onClick={() => {
                setMarked(false);
                setAttempt((value) => value + 1);
              }}
            />
            <Button
              variant="primary"
              className="flex-1 sm:min-w-56 sm:flex-none"
              icon={<Icon icon={ArrowRight} size="sm" />}
              label={t("continue")}
              onClick={onNext}
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}
