"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { SentenceMistake } from "@/entities/learning/mistakes/mistakes.types";
import {
  buildExercise,
  gradeExercise,
  playableKind,
} from "@/entities/learning/videoPractice/exerciseRegistry";
import {
  CLOZE_LADDER,
  EXERCISE_KINDS,
  EXERCISE_OUTCOMES,
} from "@/entities/learning/videoPractice/videoPractice.constants";
import type { ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import { SELF_RATINGS } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { Locale } from "@/i18n/routing";
import { formatClock, formatTimeAgo } from "@/shared/lib/format";
import { useSpeechSupport } from "@/shared/hooks/useSpeechSupport";
import { ExternalLink } from "@/ui/icons/lucide";
import { ExerciseAnswerPanel } from "../../practice/exercises/ExerciseAnswerPanel";
import { ExerciseView } from "../../practice/exercises/ExerciseView";
import { usePronunciation } from "../../practice/pronunciation/usePronunciation";
import { useSentenceAudio } from "../../review/session/useSentenceAudio";
import { PlayerFrame } from "../../video/components/PlayerFrame";
import { momentSeconds, sentenceHref } from "../mistakes.ui";
import { PracticeCard } from "./PracticeCard";

const NORMAL_RATE = 1;

type Props = {
  entry: SentenceMistake;
  now: string;
  isLast: boolean;
  onAnswer: (result: ExerciseResult) => boolean;
  onNext: () => void;
};

/** A sentence of a video, asked the way it was last missed and heard from the video itself when it can be. */
export function SentenceBoard({ entry, now, isLast, onAnswer, onNext }: Props) {
  const t = useTranslations("mistakes.practice"),
    tRow = useTranslations("mistakes.row"),
    tFaces = useTranslations("learnerReview.sentence.faces"),
    locale = useLocale() as Locale;
  const { sentence } = entry;
  const [showReadings] = usePronunciation(sentence.language);
  const [outcome, setOutcome] = useState<ExerciseResult["outcome"] | null>(null);
  // An answer that was not stored starts the exercise over, or it would stay locked with no way on.
  const [attempt, setAttempt] = useState(0);
  const [hasGivenUp, setGivenUp] = useState(false);
  const canSpeak = useSpeechSupport();
  const audio = useSentenceAudio({
    videoId: sentence.ref.videoId,
    startMs: sentence.startMs,
    endMs: sentence.endMs,
    isSpokenInVideo: sentence.isSpokenInVideo,
    text: sentence.text,
    language: sentence.language,
  });
  const canHear = audio.usesVideo || canSpeak;
  // This page asks for no microphone, so a sentence missed while shadowing is heard and repeated instead.
  const asked = entry.kind === EXERCISE_KINDS.SHADOWING ? EXERCISE_KINDS.LISTEN_REPEAT : entry.kind;
  const kind = playableKind(canHear ? asked : EXERCISE_KINDS.CLOZE, sentence);

  function settle(result: ExerciseResult) {
    if (onAnswer(result)) setOutcome(result.outcome);
    else setAttempt(attempt + 1);
  }

  function giveUp() {
    const nothing = { typed: [], selfRating: SELF_RATINGS.HARD };
    const isStored = onAnswer(gradeExercise(buildExercise(kind, sentence, CLOZE_LADDER.FIRST), nothing));
    if (!isStored) return;
    setGivenUp(true);
    setOutcome(EXERCISE_OUTCOMES.MISSED);
  }

  return (
    <PracticeCard
      entry={entry}
      aside={
        audio.usesVideo ? (
          <>
            <PlayerFrame containerRef={audio.containerRef} isReady={audio.isReady} className="min-h-50" />
            <dl className="grid grid-cols-2 gap-4 p-5 text-sm">
              <div className="min-w-0">
                <dt className="text-xs text-fg-muted">{t("moment")}</dt>
                <dd className="mt-1 font-semibold tabular-nums">{formatClock(momentSeconds(entry))}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-fg-muted">{t("lastMissed")}</dt>
                <dd className="mt-1 font-semibold">
                  {formatTimeAgo(entry.lastMissedAt, locale, new Date(now))}
                </dd>
              </div>
            </dl>
          </>
        ) : undefined
      }
      actions={
        outcome ? (
          <Button variant="primary" label={t(isLast ? "finish" : "next")} onClick={onNext} />
        ) : (
          <Button variant="ghost" label={t("giveUp")} onClick={giveUp} />
        )
      }
    >
      <h2 className="text-lg font-semibold">{tFaces(kind)}</h2>
      {sentence.translation && !outcome ? (
        <p className="rounded-control bg-surface-sunken px-4 py-3 text-sm break-words">
          {tRow("meaning", { text: sentence.translation })}
        </p>
      ) : null}
      {hasGivenUp || audio.isWaiting ? null : (
        <ExerciseView
          key={attempt}
          kind={kind}
          blanks={CLOZE_LADDER.FIRST}
          sentence={sentence}
          audio={{ play: audio.play, rate: NORMAL_RATE }}
          isOneShot
          isHintHidden
          showReadings={showReadings}
          onResult={settle}
        />
      )}
      {outcome ? (
        <ExerciseAnswerPanel
          sentence={sentence}
          translation={sentence.translation}
          outcome={outcome}
          showReadings={showReadings}
        >
          <p className="text-sm text-fg-muted">
            {t(
              outcome === EXERCISE_OUTCOMES.FINE
                ? "rightNote"
                : outcome === EXERCISE_OUTCOMES.SHAKY
                  ? "shakyNote"
                  : "wrongNote",
            )}
          </p>
          <span className="self-start">
            <Button
              size="sm"
              variant="ghost"
              label={tRow("watch")}
              href={sentenceHref(entry)}
              target="_blank"
              icon={<Icon icon={ExternalLink} size="sm" />}
            />
          </span>
        </ExerciseAnswerPanel>
      ) : null}
    </PracticeCard>
  );
}
