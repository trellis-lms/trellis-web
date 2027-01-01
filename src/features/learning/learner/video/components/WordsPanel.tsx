"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { WordReading } from "../../review/words/WordReading";
import type { SavedWord } from "@/entities/learning/videoStudy/videoStudy.types";
import { BookOpen, Trash2, Volume2 } from "@/ui/icons/lucide";
import type { PlayerRange } from "../hooks/useYouTubePlayer";
import { formatMs } from "../shared/video.format";

export type WordsPanelProps = {
  words: readonly SavedWord[];
  /** Of the words, which is how their readings are written. */
  language: string;
  /** Whether the words outlive this visit, which the empty state tells the learner. */
  isKept: boolean;
  onRemove: (id: string) => void;
  onSeek: (startMs: number) => void;
  onPlayRange: (range: PlayerRange) => void;
};

/** Saved words with the sentence they came from, and a flashcard review over them. */
export function WordsPanel({ words, language, isKept, onRemove, onSeek, onPlayRange }: WordsPanelProps) {
  const t = useTranslations("videoStudy.words");
  const [isReviewing, setReviewing] = useState(false);

  if (words.length === 0) {
    return (
      <EmptyState
        isCompact
        title={t("emptyTitle")}
        description={isKept ? t("emptyKeptDescription") : t("emptyDescription")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-fg-muted">{t("count", { count: words.length })}</p>
        <Button
          variant="primary"
          size="sm"
          label={t("review")}
          icon={<Icon icon={BookOpen} size="sm" />}
          onClick={() => setReviewing(true)}
        />
      </div>
      <ul className="divide-y divide-border rounded-card border border-border bg-surface">
        {words.map((word) => (
          <li key={word.id} className="flex items-start gap-2 px-3 py-3">
            <div className="min-w-0 flex-1">
              <p lang={language} className="text-base font-semibold text-fg">
                {word.word}
              </p>
              <WordReading pronunciation={word.pronunciation ?? []} language={language} />
              <p className="text-sm text-fg-muted">{word.meaning || t("noMeaning")}</p>
              <p className="mt-1 text-sm text-fg">{word.sentence}</p>
            </div>
            <button
              type="button"
              onClick={() => onSeek(word.startMs)}
              aria-label={t("seekTo", { time: formatMs(word.startMs) })}
              className="shrink-0 rounded-control px-1 py-0.5 font-mono text-xs text-fg-brand hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
            >
              {formatMs(word.startMs)}
            </button>
            <IconButton
              label={t("remove")}
              icon={<Icon icon={Trash2} size="sm" />}
              variant="ghost"
              size="sm"
              onClick={() => onRemove(word.id)}
            />
          </li>
        ))}
      </ul>
      {isReviewing ? (
        <Flashcards
          words={words}
          language={language}
          onClose={() => setReviewing(false)}
          onPlayRange={onPlayRange}
        />
      ) : null}
    </div>
  );
}

type FlashcardsProps = {
  words: readonly SavedWord[];
  language: string;
  onClose: () => void;
  onPlayRange: (range: PlayerRange) => void;
};

/** Front: the word. Back: its meaning and sentence, with a button that plays exactly that stretch of the video. */
function Flashcards({ words, language, onClose, onPlayRange }: FlashcardsProps) {
  const t = useTranslations("videoStudy.words");
  const [position, setPosition] = useState(0);
  const [isFlipped, setFlipped] = useState(false);
  const word = words[Math.min(position, words.length - 1)];

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      purpose="form"
    >
      <DialogHeader
        title={t("flashcardTitle")}
        subtitle={t("flashcardCount", { current: position + 1, total: words.length })}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      />
      {word ? (
        <div className="flex flex-col gap-4 p-5">
          <div className="grid min-h-40 place-items-center rounded-card bg-info-subtle p-5 text-center">
            {isFlipped ? (
              <div className="flex flex-col gap-2">
                <WordReading pronunciation={word.pronunciation ?? []} language={language} />
                <p className="text-sm text-fg-muted">{word.meaning || t("noMeaning")}</p>
                <p className="text-lg text-fg">{word.sentence}</p>
              </div>
            ) : (
              <p className="text-3xl font-semibold text-fg">{word.word}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              label={isFlipped ? t("hideAnswer") : t("showAnswer")}
              onClick={() => setFlipped((value) => !value)}
            />
            <Button
              variant="secondary"
              label={t("playOriginal")}
              icon={<Icon icon={Volume2} size="sm" />}
              onClick={() => onPlayRange({ startMs: word.startMs, endMs: word.endMs, plays: 1 })}
            />
          </div>
          <div className="flex justify-between gap-2">
            <Button
              variant="ghost"
              label={t("previousCard")}
              isDisabled={position === 0}
              onClick={() => {
                setPosition(position - 1);
                setFlipped(false);
              }}
            />
            <Button
              variant="ghost"
              label={t("nextCard")}
              isDisabled={position >= words.length - 1}
              onClick={() => {
                setPosition(position + 1);
                setFlipped(false);
              }}
            />
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
