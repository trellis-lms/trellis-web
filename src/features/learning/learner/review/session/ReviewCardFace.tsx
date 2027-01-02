"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  CARD_KINDS,
  TYPED_ANSWER_RESULTS,
  isPartOfSpeech,
  type TypedAnswerResult,
} from "@/entities/learning/review/review.constants";
import { clozeSentence } from "@/entities/learning/review/review.selectors";
import type { CardKind, ReviewCard } from "@/entities/learning/review/review.types";
import { BOARD_CARD_BORDER, BOARD_CARD_CLASS } from "@/features/learning/shared/games/panelLook";
import { useCardReading } from "@/features/learning/learner/practice/pronunciation/useCardReading";
import { speak } from "@/shared/lib/speech";
import { ExternalLink, Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { LetterKeys } from "../../practice/letters/LetterKeys";
import { PronunciationSwitch } from "../../practice/pronunciation/PronunciationSwitch";
import { usePronunciation } from "../../practice/pronunciation/usePronunciation";
import { SentenceText } from "../shared/SentenceText";
import { STATE_BADGES } from "../words/wordList.constants";
import { BLANK } from "./reviewSession.constants";

type Props = {
  card: ReviewCard;
  kind: CardKind;
  /** The card's place in the batch, for the label in its corner. */
  number: number;
  revealed: boolean;
  canSpeak: boolean;
  typed: string;
  typedResult: TypedAnswerResult | null;
  onTyped: (value: string) => void;
  isChecking: boolean;
  onReveal: () => void;
  /** Lesson pages where the sentences of this card can be watched. */
  links: readonly string[];
};

const TYPED_RESULT_BADGES = {
  [TYPED_ANSWER_RESULTS.RIGHT]: { variant: "success", label: "typedRight" },
  [TYPED_ANSWER_RESULTS.NEAR]: { variant: "info", label: "typedNear" },
  [TYPED_ANSWER_RESULTS.WRONG]: { variant: "warning", label: "typedWrong" },
} as const;

/** Below the word and its meaning, more sentences only push the buttons away. */
const MAX_SENTENCES = 2;
const FACE_CLASS =
  "relative col-start-1 row-start-1 flex min-h-80 md:tall:min-h-board-card min-w-0 flex-col gap-5 rounded-card border p-5 backface-hidden md:p-8";

/**
 * One word card, turned over in 3D like the cards of an exam: the question in front, the answer behind.
 * Both sides share one cell, so the buttons below stay where they are when it turns.
 */
export function ReviewCardFace({
  card,
  kind,
  number,
  revealed,
  canSpeak,
  typed,
  typedResult,
  isChecking,
  onTyped,
  onReveal,
  links,
}: Props) {
  const t = useTranslations("learnerReview.session"),
    tStates = useTranslations("learnerReview.states");
  const [showReadings] = usePronunciation(card.language);
  const cardReading = useCardReading(card.pronunciation, card.language);
  const readingsExist = cardReading !== null;
  const reading = showReadings ? cardReading : null;
  const cloze = clozeSentence(card);
  // A word can be saved without a sentence, so only sources that carry a sentence can be shown as one.
  const sentences = card.sources.filter((source) => source.text);
  const sentence = sentences[0]?.text ?? "";
  const pos = card.partOfSpeech && isPartOfSpeech(card.partOfSpeech) ? card.partOfSpeech : null;
  const listen = () => speak(card.surface, card.language);

  return (
    <article aria-live="polite" className="min-w-0 perspective-distant motion-safe:animate-slide-in">
      <div
        className={cn(
          "grid transition-transform duration-slow transform-3d motion-reduce:transition-none",
          revealed && "rotate-y-180",
        )}
      >
        <div
          inert={revealed}
          className={cn(FACE_CLASS, BOARD_CARD_CLASS, BOARD_CARD_BORDER, "hover:border-border-strong")}
        >
          {/* The whole card turns on a press; the button under it is the one for the keyboard. */}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden
            onClick={onReveal}
            className="absolute inset-0 cursor-pointer rounded-card"
          />
          <FaceHeader number={number} aside={t(`faces.${kind}`)}>
            <Badge variant={STATE_BADGES[card.state]} label={tStates(card.state)} />
          </FaceHeader>
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-4 text-center">
            {kind === CARD_KINDS.WORD_TO_MEANING ? (
              <>
                <h2
                  lang={card.language}
                  className="text-4xl leading-snug font-semibold break-words md:tall:text-5xl"
                >
                  {card.surface}
                </h2>
                {reading ? <p className="text-base text-fg-muted">{reading}</p> : null}
                {pos ? <Badge variant="neutral" label={t(`pos.${pos}`)} /> : null}
                {canSpeak ? (
                  <span className="relative">
                    <ListenButton onListen={listen} />
                  </span>
                ) : null}
              </>
            ) : null}
            {kind === CARD_KINDS.MEANING_TO_WORD ? (
              <>
                <h2 className="text-3xl leading-snug font-semibold break-words">{card.meaning}</h2>
                {pos ? <Badge variant="neutral" label={t(`pos.${pos}`)} /> : null}
                <div className="relative w-full max-w-sm text-left">
                  <LetterKeys language={card.language}>
                    <TextInput
                      label={t("typedLabel")}
                      placeholder={t("typedPlaceholder")}
                      value={typed}
                      onChange={onTyped}
                      onEnter={onReveal}
                      isDisabled={isChecking}
                      isOptional
                      autoComplete="off"
                      hasSpellCheck={false}
                    />
                  </LetterKeys>
                </div>
              </>
            ) : null}
            {kind === CARD_KINDS.LISTENING ? (
              <span className="relative">
                <Button
                  variant="primary"
                  size="lg"
                  label={t("listen")}
                  icon={<Icon icon={Volume2} size="md" />}
                  onClick={() => speak(sentence || card.surface, card.language)}
                />
              </span>
            ) : null}
            {kind === CARD_KINDS.CLOZE && cloze ? (
              <>
                <p lang={card.language} className="text-2xl leading-relaxed font-semibold break-words">
                  {cloze.parts.before}
                  <span aria-label={t("blank")}>{BLANK}</span>
                  {cloze.parts.after}
                </p>
                <p className="rounded-control bg-surface-sunken px-4 py-2 text-sm">{card.meaning}</p>
              </>
            ) : null}
          </div>
          <p className="text-center text-xs text-fg-muted">{t("flipHint")}</p>
        </div>

        <div inert={!revealed} className={cn(FACE_CLASS, BOARD_CARD_CLASS, "rotate-y-180 border-success")}>
          <FaceHeader number={number} aside={t("answer")} isAnswer>
            {pos ? <Badge variant="neutral" label={t(`pos.${pos}`)} /> : null}
          </FaceHeader>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-4">
            <div className="flex min-w-0 flex-col items-center gap-1 text-center">
              <p
                lang={card.language}
                className="text-3xl leading-snug font-semibold break-words md:tall:text-4xl"
              >
                {card.surface}
              </p>
              {reading ? <p className="text-base text-fg-muted">{reading}</p> : null}
            </div>
            <p className="rounded-control bg-success-subtle px-4 py-3 text-center text-lg font-semibold break-words text-success">
              {card.meaning}
            </p>
            {typedResult ? (
              <span className="max-w-full self-center text-center">
                <Badge
                  // A badge is one line by default; this one carries a sentence and what was typed.
                  className="h-auto max-w-full py-1 break-words whitespace-normal"
                  variant={TYPED_RESULT_BADGES[typedResult].variant}
                  label={t(TYPED_RESULT_BADGES[typedResult].label, { typed })}
                />
              </span>
            ) : null}
            {sentences.length ? (
              <div lang={card.language} className="rounded-control bg-surface-sunken px-4 py-3">
                <p className="mb-1 text-xs font-semibold text-fg-muted">
                  {t("fromSentence", { count: Math.min(sentences.length, MAX_SENTENCES) })}
                </p>
                {sentences.slice(0, MAX_SENTENCES).map((source) => (
                  <SentenceText
                    key={`${source.lessonId}:${source.text}`}
                    text={source.text}
                    word={card.surface}
                  />
                ))}
              </div>
            ) : null}
            {card.note ? (
              <p className="text-sm break-words text-fg-muted">{t("note", { note: card.note })}</p>
            ) : null}
          </div>
          <div className="flex min-w-0 flex-wrap items-center justify-center gap-2">
            {canSpeak ? <ListenButton onListen={listen} /> : null}
            {readingsExist ? <PronunciationSwitch language={card.language} /> : null}
            {links.map((href) => (
              <Button
                key={href}
                size="sm"
                variant="ghost"
                label={t("watchInVideo")}
                href={href}
                target="_blank"
                icon={<Icon icon={ExternalLink} size="sm" />}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

function FaceHeader({
  number,
  aside,
  isAnswer = false,
  children,
}: {
  number: number;
  aside: string;
  isAnswer?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations("learnerReview.session");
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
      <span className="flex min-w-0 items-center gap-2">
        <span className="rounded-control bg-surface-sunken px-2 py-1 font-semibold text-fg">
          {t("cardNumber", { number })}
        </span>
        {children}
      </span>
      <span className={isAnswer ? "font-semibold text-success" : "font-medium"}>{aside}</span>
    </div>
  );
}

function ListenButton({ onListen }: { onListen: () => void }) {
  const t = useTranslations("learnerReview.session");
  return (
    <Button
      size="sm"
      variant="secondary"
      label={t("listen")}
      icon={<Icon icon={Volume2} size="sm" />}
      onClick={onListen}
    />
  );
}
