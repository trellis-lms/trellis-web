"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { gradeExercise } from "@/entities/learning/videoPractice/exerciseRegistry";
import {
  SHADOWING_STEPS,
  VIDEO_STUDY_LIMITS,
  type SelfRating,
  type ShadowingStep,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { Mic, Minus, Plus, Square, Trash2, Volume2 } from "@/ui/icons/lucide";
import { RECORDER_STATUSES, useRecorder } from "../../video/hooks/useRecorder";
import { formatMs } from "../../video/shared/video.format";
import { ReadingText } from "../pronunciation/ReadingText";
import type { ExerciseProps } from "./exercise.types";
import { SelfRatingButtons } from "./SelfRatingButtons";

/** Pause between the original and the learner's take when alternating them. */
const ALTERNATE_GAP_MS = 400;
const MS_PER_SECOND = 1000;
const PLAY_ONCE = 1;

/**
 * Listen, repeat, compare. The recording is the learner's own voice kept in memory for this visit; the
 * listen and compare steps work without it, so a refused microphone does not block the exercise.
 */
export default function ShadowingExercise({
  item,
  sentence,
  audio,
  onResult,
  isOneShot = false,
  showReadings = false,
  recordingKey,
}: ExerciseProps<"shadowing">) {
  const t = useTranslations("videoStudy.shadowing");
  const [step, setStep] = useState<ShadowingStep>(SHADOWING_STEPS.LISTEN);
  const [repeats, setRepeats] = useState<number>(VIDEO_STUDY_LIMITS.MIN_REPEATS);
  const recorder = useRecorder(recordingKey);
  const takeAudioRef = useRef<HTMLAudioElement | null>(null);
  const [rating, setRating] = useState<SelfRating | null>(null);
  const alternateTimerRef = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      if (alternateTimerRef.current !== undefined) window.clearTimeout(alternateTimerRef.current);
    },
    [],
  );

  const stepLabels: Record<ShadowingStep, string> = {
    [SHADOWING_STEPS.LISTEN]: t("steps.listen"),
    [SHADOWING_STEPS.REPEAT]: t("steps.repeat"),
    [SHADOWING_STEPS.COMPARE]: t("steps.compare"),
  };

  function playMine() {
    const take = takeAudioRef.current;
    if (!take || !recorder.take) return;
    take.currentTime = 0;
    void take.play();
  }

  function alternate() {
    audio.play(PLAY_ONCE);
    if (alternateTimerRef.current !== undefined) window.clearTimeout(alternateTimerRef.current);
    // Waits for the original to finish (slowed or sped by the playback rate), then plays the take.
    alternateTimerRef.current = window.setTimeout(
      playMine,
      (sentence.endMs - sentence.startMs) / audio.rate + ALTERNATE_GAP_MS,
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ReadingText
        text={sentence.text}
        language={sentence.language}
        pronunciation={sentence.pronunciation}
        showReadings={showReadings}
        className="text-center text-2xl leading-snug font-semibold text-balance text-fg"
      />

      <ol className="grid grid-cols-3 gap-2" aria-label={t("stepsLabel")}>
        {Object.values(SHADOWING_STEPS).map((value, position) => (
          <li key={value}>
            <button
              type="button"
              aria-current={step === value ? "step" : undefined}
              onClick={() => setStep(value)}
              className={
                step === value
                  ? "w-full rounded-control border-b-2 border-brand bg-info-subtle px-2 py-2 text-sm font-medium text-fg-brand"
                  : "w-full rounded-control border-b-2 border-transparent px-2 py-2 text-sm text-fg-muted hover:bg-surface-hover"
              }
            >
              {position + 1}. {stepLabels[value]}
            </button>
          </li>
        ))}
      </ol>

      <div className="flex min-h-32 flex-col gap-3 rounded-card border border-border bg-surface p-4">
        {step === SHADOWING_STEPS.LISTEN ? (
          <>
            <p className="text-sm text-fg-muted">{t("listenHint")}</p>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1" role="group" aria-label={t("repeatsLabel")}>
                <IconButton
                  label={t("fewer")}
                  icon={<Icon icon={Minus} size="sm" />}
                  variant="secondary"
                  size="sm"
                  isDisabled={repeats <= VIDEO_STUDY_LIMITS.MIN_REPEATS}
                  onClick={() => setRepeats((value) => value - 1)}
                />
                <span aria-live="polite" className="min-w-16 text-center text-sm text-fg">
                  {t("repeats", { count: repeats })}
                </span>
                <IconButton
                  label={t("more")}
                  icon={<Icon icon={Plus} size="sm" />}
                  variant="secondary"
                  size="sm"
                  isDisabled={repeats >= VIDEO_STUDY_LIMITS.MAX_REPEATS}
                  onClick={() => setRepeats((value) => value + 1)}
                />
              </div>
              <Button
                variant="primary"
                label={t("listen")}
                icon={<Icon icon={Volume2} size="sm" />}
                onClick={() => audio.play(repeats)}
              />
            </div>
          </>
        ) : null}

        {step === SHADOWING_STEPS.REPEAT ? (
          <RecordStep
            recorder={recorder}
            onListen={() => audio.play(PLAY_ONCE)}
            onNext={() => setStep(SHADOWING_STEPS.COMPARE)}
          />
        ) : null}

        {step === SHADOWING_STEPS.COMPARE ? (
          <>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                label={t("hearOriginal")}
                icon={<Icon icon={Volume2} size="sm" />}
                onClick={() => audio.play(PLAY_ONCE)}
              />
              <Button
                variant="secondary"
                size="sm"
                label={t("hearMine")}
                icon={<Icon icon={Mic} size="sm" />}
                isDisabled={!recorder.take}
                onClick={playMine}
              />
              <Button
                variant="secondary"
                size="sm"
                label={t("alternate")}
                isDisabled={!recorder.take}
                onClick={alternate}
              />
            </div>
            {recorder.take ? (
              // The learner's own recording, so there is no transcript to caption it with.
              <audio ref={takeAudioRef} src={recorder.take.url} controls className="w-full" />
            ) : (
              <p className="text-sm text-fg-muted">{t("noTake")}</p>
            )}
            <SelfRatingButtons
              value={rating}
              isDisabled={isOneShot && rating !== null}
              onRate={(value) => {
                setRating(value);
                onResult(gradeExercise(item, { typed: [], selfRating: value }));
                // Rating ends the attempt: the take is deleted, not kept (storage policy).
                recorder.finish();
              }}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}

type RecordStepProps = {
  recorder: ReturnType<typeof useRecorder>;
  onListen: () => void;
  onNext: () => void;
};

function RecordStep({ recorder, onListen, onNext }: RecordStepProps) {
  const t = useTranslations("videoStudy.shadowing");
  const isRecording = recorder.status === RECORDER_STATUSES.RECORDING;
  const message: Partial<Record<typeof recorder.status, string>> = {
    [RECORDER_STATUSES.DENIED]: t("recorder.denied"),
    [RECORDER_STATUSES.NO_DEVICE]: t("recorder.noDevice"),
    [RECORDER_STATUSES.FAILED]: t("recorder.failed"),
  };

  return (
    <>
      <p className="text-sm text-fg-muted">{t("repeatHint")}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          label={t("listenOnce")}
          icon={<Icon icon={Volume2} size="sm" />}
          onClick={onListen}
        />
        {recorder.isSupported ? (
          isRecording ? (
            <Button
              variant="destructive"
              size="sm"
              label={t("stop")}
              icon={<Icon icon={Square} size="sm" />}
              onClick={recorder.stop}
            />
          ) : (
            <Button
              variant="primary"
              size="sm"
              label={t("record")}
              icon={<Icon icon={Mic} size="sm" />}
              onClick={() => void recorder.start()}
            />
          )
        ) : null}
        {isRecording ? (
          <span role="status" className="font-mono text-sm text-fg">
            {t("recording", { time: formatMs(recorder.elapsedMs) })}
          </span>
        ) : null}
        {recorder.take ? (
          <>
            <span className="font-mono text-sm text-fg-muted">
              {t("recorded", { seconds: Math.max(1, Math.round(recorder.take.durationMs / MS_PER_SECOND)) })}
            </span>
            <IconButton
              label={t("discard")}
              icon={<Icon icon={Trash2} size="sm" />}
              variant="ghost"
              size="sm"
              onClick={recorder.discard}
            />
          </>
        ) : null}
      </div>
      {recorder.isSupported ? null : <p className="text-sm text-fg-muted">{t("recorder.unsupported")}</p>}
      {message[recorder.status] ? (
        <p role="alert" className="text-sm text-danger">
          {message[recorder.status]}
        </p>
      ) : null}
      <div>
        <Button variant="ghost" size="sm" label={t("toCompare")} onClick={onNext} />
      </div>
    </>
  );
}
