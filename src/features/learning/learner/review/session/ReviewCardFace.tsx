"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CARD_KINDS, isPartOfSpeech } from "@/entities/learning/review/review.constants";
import { clozeSentence } from "@/entities/learning/review/review.selectors";
import type { CardKind, ReviewCard } from "@/entities/learning/review/review.types";
import { hasReadings } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import { speak } from "@/shared/lib/speech";
import { ExternalLink, Volume2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { PronunciationSwitch } from "../../practice/pronunciation/PronunciationSwitch";
import { usePronunciation } from "../../practice/pronunciation/usePronunciation";
import { SOURCE_LINK_KINDS, type SourceLink } from "../shared/sourceLink";
import { SentenceText } from "../shared/SentenceText";
import { BLANK } from "./reviewSession.constants";

type Props = {
  card: ReviewCard;
  kind: CardKind;
  revealed: boolean;
  canSpeak: boolean;
  typed: string;
  typedRight: boolean | null;
  onTyped: (value: string) => void;
  onSubmitTyped: () => void;
  /** Where the video or exam the word came from opens, when the learner can open it. */
  links: readonly SourceLink[];
};

const HIGHLIGHT_STYLE = "rounded-control bg-surface-sunken px-1 font-semibold text-fg-brand";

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
  links,
}: Props) {
  const t = useTranslations("learnerReview.session"),
    tCard = useTranslations("learnerReview.card");
  const [showReadings] = usePronunciation(card.language);
  const readingsExist = hasReadings(card.pronunciation);
  const cloze = clozeSentence(card);
  // An exam key term may come without an example, so only sources that carry a sentence can be shown as one.
  const sentences = card.sources.filter((source) => source.text);
  const sentence = sentences[0]?.text ?? "";
  const showWord = kind !== CARD_KINDS.WORD_TO_MEANING;
  const showMeaning = kind !== CARD_KINDS.MEANING_TO_WORD && kind !== CARD_KINDS.CLOZE;
  const pos = card.partOfSpeech && isPartOfSpeech(card.partOfSpeech) ? card.partOfSpeech : null;
  // Sources are shown in full once revealed: the sentence a word was saved from is its best context.
  const others = sentences.filter((source) => source.text !== cloze?.text);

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
          {showReadings && readingsExist ? (
            <p className="text-base text-fg-muted">{card.pronunciation.join(" ")}</p>
          ) : null}
          {showMeaning ? <p className="text-lg break-words">{card.meaning}</p> : null}
          {kind !== CARD_KINDS.CLOZE && sentence ? (
            <SentenceText text={sentence} word={card.surface} />
          ) : null}
          {kind === CARD_KINDS.CLOZE && cloze ? <SentenceText text={cloze.text} word={card.surface} /> : null}
          {others.length ? (
            <ul className="flex flex-col gap-2 text-sm text-fg-muted">
              {others.slice(kind === CARD_KINDS.CLOZE ? 0 : 1).map((source) => (
                <li key={`${source.keyTermId ?? source.lessonId}:${source.text}`}>
                  <SentenceText text={source.text} word={card.surface} />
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
            {readingsExist ? <PronunciationSwitch language={card.language} /> : null}
            {links.map((link) =>
              link.kind === SOURCE_LINK_KINDS.VIDEO ? (
                <Button
                  key={link.href}
                  size="sm"
                  variant="ghost"
                  label={t("watchInVideo")}
                  href={link.href}
                  target="_blank"
                  icon={<Icon icon={ExternalLink} size="sm" />}
                />
              ) : link.href ? (
                <Button
                  key={link.href}
                  size="sm"
                  variant="ghost"
                  label={tCard("fromExam", { title: link.title })}
                  href={link.href}
                  // The session is kept open: a result page is read, then closed.
                  target="_blank"
                  icon={<Icon icon={ExternalLink} size="sm" />}
                />
              ) : (
                <span key={link.title} className="text-sm text-fg-muted">
                  {tCard("fromExam", { title: link.title })}
                </span>
              ),
            )}
          </div>
        </div>
      ) : null}
    </article>
  );
}
