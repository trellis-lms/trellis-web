"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { VideoLessonDraft, VideoProgress } from "@/entities/instructor/videoLessons/videoLessons.types";
import { hasReadings } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import type { SelfRating } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { SelfRatingButtons } from "@/features/learning/learner/practice/exercises/SelfRatingButtons";
import { PronunciationSwitch } from "@/features/learning/learner/practice/pronunciation/PronunciationSwitch";
import { ReadingText } from "@/features/learning/learner/practice/pronunciation/ReadingText";
import { usePronunciation } from "@/features/learning/learner/practice/pronunciation/usePronunciation";
import { RECORDER_STATUSES, useRecorder } from "@/features/learning/learner/video/hooks/useRecorder";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";
import { useLatest } from "@/shared/hooks/useLatest";
import { Mic, Repeat, RotateCcw, Square, Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { SentenceTools } from "./SentenceTools";
import type { LessonAudio } from "./useLessonAudio";
import {
  ACTION_BAR_CLASS,
  MAIN_ACTION_CLASS,
  ALTERNATE_GAP_MS,
  LESSON_KEYS,
  PANEL_CLASS,
  RATING_KEYS,
} from "./videoLessonWork.constants";

type Props = {
  lesson: VideoLessonDraft;
  progress: VideoProgress | undefined;
  cueIndex: number;
  cue: TranscriptSegment;
  position: number;
  recordingKey: string;
  audio: LessonAudio;
  onRate: (rating: SelfRating) => void;
  /** The words to learn in this sentence. */
  children?: ReactNode;
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]") !== null;

/**
 * One sentence: hear it, say it, hear yourself next to it, judge it. The recording stays in the
 * browser; without a microphone the same steps work out loud. Remount per sentence.
 */
export function SpeakPanel({
  lesson,
  progress,
  cueIndex,
  cue,
  position,
  recordingKey,
  audio,
  onRate,
  children,
}: Props) {
  const t = useTranslations("videoLessons.student.speak"),
    tStudent = useTranslations("videoLessons.student"),
    tShadow = useTranslations("videoStudy.shadowing");
  const recorder = useRecorder(recordingKey);
  const [isOutLoud, setOutLoud] = useState(false);
  const [showReadings] = usePronunciation(lesson.language);
  const takeRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const isRecording = recorder.status === RECORDER_STATUSES.RECORDING;
  const blocked: Partial<Record<typeof recorder.status, string>> = {
    [RECORDER_STATUSES.DENIED]: t("denied"),
    [RECORDER_STATUSES.NO_DEVICE]: t("noDevice"),
    [RECORDER_STATUSES.FAILED]: t("failed"),
  };
  const blockedText = recorder.isSupported ? blocked[recorder.status] : t("unsupported");
  const canRate = !isRecording && (recorder.take !== undefined || isOutLoud || blockedText !== undefined);
  const readingsExist = hasReadings([cue]);
  const previous = progress?.spoken[String(cueIndex)];

  function playMine() {
    const take = takeRef.current;
    if (!take) return;
    take.currentTime = 0;
    void take.play();
  }
  function alternate() {
    audio.play(cue);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(playMine, (cue.endMs - cue.startMs) / audio.rate + ALTERNATE_GAP_MS);
  }
  function rate(rating: SelfRating) {
    // Judged, so the take has done its job: it is deleted rather than kept.
    recorder.finish();
    onRate(rating);
  }

  const onKeyRef = useLatest((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || isTyping(event.target)) return;
    const key = event.key.toLowerCase();
    const rating = RATING_KEYS[key];
    if (key === LESSON_KEYS.LISTEN && !isRecording) audio.play(cue);
    else if (key === LESSON_KEYS.RECORD && recorder.isSupported) {
      if (isRecording) recorder.stop();
      else void recorder.start();
    } else if (rating && canRate) rate(rating);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyRef.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [onKeyRef]);

  return (
    <section className={cn(PANEL_CLASS, "flex flex-col")} aria-label={t("title")}>
      <SentenceTools position={position} total={lesson.keyCueIndexes.length} audio={audio}>
        {readingsExist ? <PronunciationSwitch language={lesson.language} /> : null}
      </SentenceTools>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 px-4 py-4 text-center sm:gap-5 sm:px-6 sm:py-6">
        <div className="min-w-0">
          <ReadingText
            text={cue.text}
            language={lesson.language}
            pieces={cue.pieces}
            showReadings={showReadings}
            className="text-xl leading-snug font-semibold text-balance sm:text-2xl"
          />
          {lesson.translations[cueIndex] ? (
            <p className="mt-2 break-words text-fg-muted">{lesson.translations[cueIndex]}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            variant="secondary"
            icon={<Icon icon={Volume2} size="sm" />}
            label={t("original")}
            isDisabled={isRecording}
            onClick={() => audio.play(cue)}
          />
          {recorder.take && !isRecording ? (
            <>
              <Button
                variant="secondary"
                icon={<Icon icon={Mic} size="sm" />}
                label={t("mine")}
                onClick={playMine}
              />
              <Button
                variant="secondary"
                icon={<Icon icon={Repeat} size="sm" />}
                label={t("both")}
                onClick={alternate}
              />
            </>
          ) : null}
        </div>
        {/* The student's own recording, so there is no transcript to caption it with. */}
        {recorder.take ? <audio ref={takeRef} src={recorder.take.url} className="hidden" /> : null}
        {blockedText ? (
          <p role="status" className="text-sm text-fg-muted">
            {blockedText}
          </p>
        ) : (
          <p className="text-sm text-fg-muted">
            {recorder.take
              ? t("compareHint")
              : previous
                ? t("before", { rating: tShadow(`ratings.${previous.rating}`), tries: previous.tries })
                : t("hint")}
          </p>
        )}
      </div>
      {children}
      <div className={ACTION_BAR_CLASS}>
        {isRecording ? (
          <Button
            variant="destructive"
            size="lg"
            className={MAIN_ACTION_CLASS}
            icon={<Icon icon={Square} size="sm" />}
            label={t("stop", { time: formatMs(recorder.elapsedMs) })}
            onClick={recorder.stop}
          />
        ) : canRate ? (
          <>
            <SelfRatingButtons value={null} onRate={rate} />
            {recorder.take ? (
              <span className="self-center">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={RotateCcw} size="sm" />}
                  label={t("recordAgain")}
                  onClick={() => void recorder.start()}
                />
              </span>
            ) : null}
          </>
        ) : (
          <>
            <Button
              variant="primary"
              size="lg"
              className={MAIN_ACTION_CLASS}
              icon={<Icon icon={Mic} size="sm" />}
              label={t("record")}
              onClick={() => void recorder.start()}
            />
            <span className="self-center">
              <Button variant="ghost" size="sm" label={t("outLoud")} onClick={() => setOutLoud(true)} />
            </span>
          </>
        )}
        <p className="hidden text-center text-xs text-fg-muted lg:block">{tStudent("shortcuts")}</p>
      </div>
    </section>
  );
}
