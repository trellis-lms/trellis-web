"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import {
  WORD_MEANING_UNAVAILABLE_CODE,
  type WordMeaning,
} from "@/entities/learning/videoStudy/wordMeaning/wordMeaning.api";
import { useWordMeaning } from "@/entities/learning/videoStudy/wordMeaning/wordMeaning.queries";
import { ApiError } from "@/shared/api/apiError";
import { useHasVoice } from "@/shared/hooks/useHasVoice";
import { speak } from "@/shared/lib/speech";
import { Bookmark, Check, NotebookPen, RotateCcw, Volume2 } from "@/ui/icons/lucide";

export type WordPopoverContentProps = {
  word: string;
  sentence: string;
  /** Of a stored transcript, whose readings of the line the backend can use. */
  transcriptId?: string | undefined;
  /** Of the line, and what the learner reads explanations in. */
  language: string;
  targetLanguage: string;
  /** Glossary meaning in the UI language, when the fixture has one. */
  glossaryMeaning: string | undefined;
  isSaved: boolean;
  /** A save or un-save is on its way. */
  isBusy?: boolean;
  /** Left out where words cannot be saved (My learning is off). */
  onSave?: ((meaning: string, found: WordMeaning | undefined) => void) | undefined;
  /** Takes the word back off; left out where a saved word cannot be taken back here. */
  onRemove?: (() => void) | undefined;
  /** How the word is said, once looked up, for a card saved without it. */
  onPronounced?: ((pronunciation: readonly string[]) => void) | undefined;
  onNote: () => void;
  onReplay: () => void;
};

/** How the word is said: for Japanese the kana, then the romaji. */
const spoken = (meaning: WordMeaning) => [meaning.reading, meaning.pronunciation].filter(Boolean).join(" · ");

/**
 * What a pressed word shows: what it means in this line and how it is said, from the AI provider, and
 * the meaning the learner saves with it, which they may write themselves.
 */
export function WordPopoverContent({
  word,
  sentence,
  transcriptId,
  language,
  targetLanguage,
  glossaryMeaning,
  isSaved,
  isBusy = false,
  onSave,
  onRemove,
  onPronounced,
  onNote,
  onReplay,
}: WordPopoverContentProps) {
  const t = useTranslations("videoStudy.popover");
  // Undefined until the learner types: the field then follows what was found.
  const [typed, setTyped] = useState<string>();
  const isAsked = !glossaryMeaning && language !== CONTENT_LANGUAGES.UNKNOWN;
  const lookup = useWordMeaning(
    {
      word,
      line: sentence,
      sourceLanguage: language,
      targetLanguage,
      ...(transcriptId ? { transcriptId } : {}),
    },
    isAsked,
  );
  const found = lookup.data;
  const meaning = typed ?? glossaryMeaning ?? found?.meaning ?? "";
  const said = found?.cardPronunciation;
  const pronounced = useEffectEvent((pronunciation: readonly string[]) => onPronounced?.(pronunciation));
  // Once per answer, and again if the word is saved while its popup is open.
  useEffect(() => {
    if (isSaved && said?.length) pronounced(said);
  }, [isSaved, said]);
  const canListen = useHasVoice(language);
  const isUnavailable =
    lookup.error instanceof ApiError && lookup.error.code === WORD_MEANING_UNAVAILABLE_CODE;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="flex items-center justify-between gap-2">
          <p lang={language} className="text-lg font-semibold break-words text-fg">
            {word}
          </p>
          {canListen ? (
            <Button
              size="sm"
              variant="ghost"
              isIconOnly
              label={t("listen")}
              icon={<Icon icon={Volume2} size="sm" />}
              onClick={() => speak(word, language)}
            />
          ) : null}
        </div>
        {found ? (
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-fg-muted">
            {spoken(found) ? <span>{spoken(found)}</span> : null}
            <span className="text-xs">{t(`wordClass.${found.wordClass}`)}</span>
          </p>
        ) : null}
        <p lang={language} className="mt-1 text-sm text-fg-muted">
          {sentence}
        </p>
      </div>
      <div aria-live="polite" className="empty:hidden">
        {glossaryMeaning ? (
          <p className="rounded-control bg-info-subtle px-3 py-2 text-sm text-fg">{glossaryMeaning}</p>
        ) : found ? (
          <div className="rounded-control bg-info-subtle px-3 py-2">
            <p className="text-sm font-medium text-fg">{found.meaning}</p>
            {found.explanation ? <p className="mt-1 text-sm text-fg-muted">{found.explanation}</p> : null}
          </div>
        ) : lookup.isFetching ? (
          <div role="status" aria-label={t("meaningLoading")} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-2/3 rounded-control" />
            <Skeleton className="h-4 w-full rounded-control" />
          </div>
        ) : lookup.isError ? (
          <div className="flex flex-col items-start gap-1">
            <p className="text-sm text-fg-muted">
              {isUnavailable ? t("meaningUnavailable") : t("meaningFailed")}
            </p>
            {isUnavailable ? null : (
              <Button
                size="sm"
                variant="ghost"
                label={t("retry")}
                icon={<Icon icon={RotateCcw} size="sm" />}
                onClick={() => void lookup.refetch()}
              />
            )}
          </div>
        ) : null}
      </div>
      {onSave && !isSaved ? (
        <TextInput
          label={t("ownMeaning")}
          size="sm"
          value={meaning}
          onChange={setTyped}
          placeholder={t("ownMeaningPlaceholder")}
          width="100%"
        />
      ) : null}
      <div className="flex flex-wrap gap-2">
        {onSave ? (
          <Button
            size="sm"
            variant="primary"
            label={isSaved ? t("saved") : t("save")}
            icon={<Icon icon={isSaved ? Check : Bookmark} size="sm" />}
            isDisabled={isSaved || isBusy}
            onClick={() => onSave(meaning.trim(), found)}
          />
        ) : null}
        {isSaved && onRemove ? (
          <Button size="sm" variant="ghost" label={t("unsave")} isDisabled={isBusy} onClick={onRemove} />
        ) : null}
        <Button
          size="sm"
          variant="secondary"
          label={t("note")}
          icon={<Icon icon={NotebookPen} size="sm" />}
          onClick={onNote}
        />
        <Button
          size="sm"
          variant="secondary"
          label={t("replay")}
          icon={<Icon icon={RotateCcw} size="sm" />}
          onClick={onReplay}
        />
      </div>
    </div>
  );
}
