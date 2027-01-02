"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { ReviewCard } from "@/entities/learning/review/review.types";
import { playableKind } from "@/entities/learning/videoPractice/exerciseRegistry";
import { EXERCISE_KINDS } from "@/entities/learning/videoPractice/videoPractice.constants";
import {
  cardSentenceOf,
  sentenceCardExercise,
} from "@/entities/learning/videoPractice/videoPractice.selectors";
import type {
  CheckAnswer,
  ExerciseAttempt,
  ExerciseOutcome,
  ExerciseResult,
} from "@/entities/learning/videoPractice/videoPractice.types";
import { hasReadings } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import { ExternalLink, Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { ExerciseAnswerPanel } from "../../practice/exercises/ExerciseAnswerPanel";
import { ExerciseView } from "../../practice/exercises/ExerciseView";
import { PronunciationSwitch } from "../../practice/pronunciation/PronunciationSwitch";
import { BOARD_CARD_BORDER, BOARD_CARD_CLASS } from "@/features/learning/shared/games/panelLook";
import { usePronunciation } from "../../practice/pronunciation/usePronunciation";
import { PlayerFrame } from "../../video/components/PlayerFrame";
import { sentenceVideoHref } from "../shared/sentenceVideoHref";
import { SESSION_ACTIONS_CLASSES } from "./reviewSession.constants";
import { SentenceFacts } from "./SentenceFacts";
import { useSentenceAudio } from "./useSentenceAudio";

const NORMAL_RATE = 1;

type Props = {
  card: ReviewCard;
  revealed: boolean;
  outcome: ExerciseOutcome | null;
  canSpeak: boolean;
  /** Every earlier answer to this sentence, oldest first. */
  attempts: readonly ExerciseAttempt[];
  now: string;
  /** Show the answer, then the ratings. */
  actions: ReactNode;
  check: CheckAnswer;
  onAnswered: (result: ExerciseResult) => void;
};

/**
 * A sentence of one of the learner's videos, asked as one of the exercises of the video page: heard and
 * repeated while new, with a gap while being learned, by ear once known. How it went decides the rating.
 */
export function SentenceCardFace({
  card,
  revealed,
  outcome,
  canSpeak,
  attempts,
  now,
  actions,
  check,
  onAnswered,
}: Props) {
  const t = useTranslations("learnerReview.sentence"),
    tSession = useTranslations("learnerReview.session");
  const [showReadings] = usePronunciation(card.language);
  const audio = useSentenceAudio({
    videoId: card.sentence?.videoId ?? "",
    startMs: card.sentence?.startMs ?? 0,
    endMs: card.sentence?.endMs ?? 0,
    isSpokenInVideo: card.sentence?.isSpokenInVideo ?? false,
    text: card.surface,
    language: card.language,
  });
  const canHear = audio.usesVideo || canSpeak;
  const sentence = cardSentenceOf(card);
  const step = sentenceCardExercise(card);
  // Without a video or a voice nothing can be heard, so the sentence is asked in writing.
  const kind = playableKind(canHear ? step.kind : EXERCISE_KINDS.CLOZE, sentence);
  const href = sentenceVideoHref(card);
  return (
    <article
      className={cn(
        "mx-auto grid w-full min-w-0 overflow-hidden rounded-card border",
        BOARD_CARD_CLASS,
        BOARD_CARD_BORDER,
        audio.usesVideo ? "lg:grid-cols-2 lg:grid-rows-[auto_1fr]" : "max-w-2xl",
      )}
    >
      {audio.usesVideo ? (
        // YouTube asks for a player at least 200 pixels tall. In one column it follows the exercise, so the
        // question is not pushed below the fold; it only has to be there to be heard.
        <PlayerFrame
          containerRef={audio.containerRef}
          isReady={audio.isReady}
          poster={audio.poster}
          className="order-last min-h-50 lg:order-none"
        />
      ) : null}
      <div
        className={cn(
          "flex min-w-0 flex-col gap-5 p-5 md:p-6",
          audio.usesVideo && "lg:row-span-2 lg:border-l lg:border-border",
        )}
      >
        <h2 className="text-lg font-semibold">{t(`faces.${kind}`)}</h2>
        {kind === EXERCISE_KINDS.CLOZE && card.meaning && !revealed ? (
          <p className="rounded-control bg-surface-sunken px-4 py-3 text-sm break-words">{card.meaning}</p>
        ) : null}
        {revealed && !outcome ? null : (
          <ExerciseView
            kind={kind}
            blanks={step.blanks}
            sentence={sentence}
            audio={{ play: audio.play, rate: NORMAL_RATE }}
            isOneShot
            isHintHidden
            showReadings={showReadings}
            check={check}
            onResult={onAnswered}
          />
        )}
        {revealed ? (
          <ExerciseAnswerPanel
            sentence={sentence}
            translation={card.meaning || t("noTranslation")}
            outcome={outcome}
            showReadings={showReadings}
          >
            {outcome ? null : <p className="text-sm text-fg-muted">{t("gaveUp")}</p>}
            <div className="flex flex-wrap items-center gap-2">
              {/* An answered exercise still has its own play button. */}
              {canHear && !outcome ? (
                <Button
                  size="sm"
                  variant="secondary"
                  label={tSession("listen")}
                  icon={<Icon icon={Volume2} size="sm" />}
                  onClick={audio.play}
                />
              ) : null}
              {href ? (
                <Button
                  size="sm"
                  variant="ghost"
                  label={t("watch")}
                  href={href}
                  // The video page carries the player's security headers, which only a new document picks up.
                  target="_blank"
                  icon={<Icon icon={ExternalLink} size="sm" />}
                />
              ) : null}
              {hasReadings([sentence]) ? <PronunciationSwitch language={card.language} /> : null}
            </div>
          </ExerciseAnswerPanel>
        ) : null}
        <div className={cn(SESSION_ACTIONS_CLASSES, "md:mt-auto md:border-t md:pt-5")}>{actions}</div>
      </div>
      {card.sentence ? (
        <SentenceFacts
          sentence={card.sentence}
          attempts={attempts}
          now={now}
          className="border-t border-border p-5 md:p-6"
        />
      ) : null}
    </article>
  );
}
