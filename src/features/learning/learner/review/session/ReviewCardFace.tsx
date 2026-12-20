"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CARD_KINDS } from "@/entities/learning/review/review.constants";
import { clozeSentence, splitAroundWord } from "@/entities/learning/review/review.selectors";
import type { CardKind, ReviewCard } from "@/entities/learning/review/review.types";
import { speak } from "@/shared/lib/speech";
import { ExternalLink, Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { BLANK, isPartOfSpeech } from "./reviewSession.constants";

type Props = {
  card: ReviewCard;
  kind: CardKind;
  revealed: boolean;
  canSpeak: boolean;
  typed: string;
  typedRight: boolean | null;
  onTyped: (value: string) => void;
  onSubmitTyped: () => void;
  /** Where the lesson the word came from opens, when the learner can open it. */
  videoHref: string | null;
};

const SENTENCE_STYLE = "text-base leading-relaxed text-fg";
const HIGHLIGHT_STYLE = "rounded-control bg-surface-sunken px-1 font-semibold text-fg-brand";

/** The sentence with the saved word picked out, or the plain sentence when the word is not in it. */
function Sentence({ text, word }: { text: string; word: string }) {
  const parts = splitAroundWord(text, word);
  if (!parts) return <p className={SENTENCE_STYLE}>{text}</p>;
  return (
    <p className={SENTENCE_STYLE}>
      {parts.before}
      <mark className={HIGHLIGHT_STYLE}>{parts.match}</mark>
      {parts.after}
    </p>
  );
}

/**
 * One card's two sides. The prompt depends on the card's kind; the answer block adds only what the
 * prompt did not already show. Keyed by the caller so each new card slides in.
 */
export function ReviewCardFace({
  card,
  kind,
  revealed,
  canSpeak,
  typed,
  typedRight,
  onTyped,
  onSubmitTyped,
  videoHref,
}: Props) {
  const t = useTranslations("learnerReview.session");
  const cloze = clozeSentence(card);
  const sentence = card.sources[0]?.text ?? "";
  const showWord = kind !== CARD_KINDS.WORD_TO_MEANING;
  const showMeaning = kind !== CARD_KINDS.MEANING_TO_WORD && kind !== CARD_KINDS.CLOZE;
  const pos = card.partOfSpeech && isPartOfSpeech(card.partOfSpeech) ? card.partOfSpeech : null;
  // Sources are shown in full once revealed: the sentence a word was saved from is its best context.
  const others = card.sources.filter((source) => source.text !== cloze?.text);

  return (
    <article
      aria-live="polite"
      className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 motion-safe:animate-slide-in md:p-8"
    >
      <p className="text-xs font-medium text-fg-muted">{t(`faces.${kind}`)}</p>

      <div className="flex min-w-0 flex-col items-center gap-4 text-center">
        {kind === CARD_KINDS.WORD_TO_MEANING ? (
          <h1 className="text-3xl leading-snug font-semibold break-words">{card.surface}</h1>
        ) : null}
        {kind === CARD_KINDS.MEANING_TO_WORD ? (
          <>
            <h1 className="text-2xl leading-snug font-semibold break-words">{card.meaning}</h1>
            {!revealed ? (
              <div className="w-full max-w-sm text-left">
                <TextInput
                  label={t("typedLabel")}
                  placeholder={t("typedPlaceholder")}
                  value={typed}
                  onChange={onTyped}
                  onEnter={onSubmitTyped}
                  isOptional
                  autoComplete="off"
                />
              </div>
            ) : null}
          </>
        ) : null}
        {kind === CARD_KINDS.LISTENING ? (
          <Button
            variant="primary"
            size="lg"
            label={t("listen")}
            icon={<Icon icon={Volume2} size="md" />}
            onClick={() => speak(sentence || card.surface, card.language)}
          />
        ) : null}
        {kind === CARD_KINDS.CLOZE && cloze ? (
          <>
            <p className="text-xl leading-relaxed break-words">
              {cloze.parts.before}
              {revealed ? (
                <mark className={HIGHLIGHT_STYLE}>{cloze.parts.match}</mark>
              ) : (
                <span aria-label={t("blank")}>{BLANK}</span>
              )}
              {cloze.parts.after}
            </p>
            <p className="text-sm text-fg-muted">{card.meaning}</p>
          </>
        ) : null}
      </div>

      {revealed ? (
        <div className="flex min-w-0 flex-col gap-4 border-t border-border pt-5 motion-safe:animate-fade-in">
          {typedRight !== null ? (
            <span className="self-start">
              <Badge
                variant={typedRight ? "success" : "warning"}
                label={typedRight ? t("typedRight") : t("typedWrong", { typed })}
              />
            </span>
          ) : null}
          {showWord ? <p className="text-2xl font-semibold break-words">{card.surface}</p> : null}
          {pos ? (
            <span className="self-start">
              <Badge variant="neutral" label={t(`pos.${pos}`)} />
            </span>
          ) : null}
          {showMeaning ? <p className="text-lg break-words">{card.meaning}</p> : null}
          {kind !== CARD_KINDS.CLOZE && sentence ? <Sentence text={sentence} word={card.surface} /> : null}
          {kind === CARD_KINDS.CLOZE && cloze ? <Sentence text={cloze.text} word={card.surface} /> : null}
          {others.length ? (
            <ul className="flex flex-col gap-2 text-sm text-fg-muted">
              {others.slice(kind === CARD_KINDS.CLOZE ? 0 : 1).map((source) => (
                <li key={`${source.lessonId}:${source.text}`}>
                  <Sentence text={source.text} word={card.surface} />
                </li>
              ))}
            </ul>
          ) : null}
          <div className={cn("flex flex-wrap items-center gap-2")}>
            {canSpeak ? (
              <Button
                size="sm"
                variant="secondary"
                label={t("listen")}
                icon={<Icon icon={Volume2} size="sm" />}
                onClick={() => speak(sentence || card.surface, card.language)}
              />
            ) : null}
            {videoHref ? (
              <Button
                size="sm"
                variant="ghost"
                label={t("watchInVideo")}
                href={videoHref}
                target="_blank"
                icon={<Icon icon={ExternalLink} size="sm" />}
              />
            ) : null}
          </div>
        </div>
      ) : null}
    </article>
  );
}
