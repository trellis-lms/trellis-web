"use client";

import {
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Badge } from "@astryxdesign/core/Badge";
import { TextArea } from "@astryxdesign/core/TextArea";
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
import { Bookmark, Check, NotebookPen, RotateCcw, Volume2, X } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { WordSheetContext } from "./WordLookupPopup";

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

const ENTER_KEY_HINT = "done";
/** Characters of the sentence kept before the word, so one cut line still shows it. */
const SNIPPET_LEAD = 24;

function SentenceLine({ sentence, word, language }: { sentence: string; word: string; language: string }) {
  const at = sentence.toLocaleLowerCase().indexOf(word.toLocaleLowerCase());
  const before = at < 0 ? sentence : sentence.slice(0, at);
  return (
    <p lang={language} className="truncate text-sm text-fg-muted">
      {at > SNIPPET_LEAD ? `…${before.slice(-SNIPPET_LEAD)}` : before}
      {at < 0 ? null : (
        <>
          <span className="rounded-control bg-info-subtle font-semibold text-fg">
            {sentence.slice(at, at + word.length)}
          </span>
          {sentence.slice(at + word.length)}
        </>
      )}
    </p>
  );
}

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
  const sheet = useContext(WordSheetContext);
  const hasField = onSave !== undefined && !isSaved;
  const [isFocused, setFocused] = useState(false);
  // The field goes once the word is saved, without always saying it lost the focus.
  const isTyping = isFocused && hasField;
  const setSheetTyping = sheet?.setTyping;
  useEffect(() => setSheetTyping?.(isTyping), [setSheetTyping, isTyping]);
  const field = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [meaning, hasField, sheet]);

  function save() {
    if (!onSave || isSaved || isBusy) return;
    onSave(meaning.trim(), found);
    field.current?.blur();
  }

  function handleKeyDown(event: KeyboardEvent) {
    // While an input method is composing, Enter picks its candidate.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    save();
  }

  const listenButton = canListen ? (
    <Button
      size="sm"
      variant="ghost"
      isIconOnly
      label={t("listen")}
      icon={<Icon icon={Volume2} size="sm" />}
      onClick={() => speak(word, language)}
    />
  ) : null;

  const reading = found ? spoken(found) ? <span>{spoken(found)}</span> : null : null;

  const meaningBlock = (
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
  );

  const noteButton = (
    <Button
      size={sheet ? "md" : "sm"}
      variant="secondary"
      className={sheet ? "w-full" : undefined}
      label={t("note")}
      icon={<Icon icon={NotebookPen} size="sm" />}
      onClick={onNote}
    />
  );
  const replayButton = (
    <Button
      size={sheet ? "md" : "sm"}
      variant="secondary"
      className={sheet ? "w-full" : undefined}
      label={t("replay")}
      icon={<Icon icon={RotateCcw} size="sm" />}
      onClick={onReplay}
    />
  );
  const saveButton = onSave ? (
    <Button
      size={sheet ? "md" : "sm"}
      variant="primary"
      className={sheet ? "w-full" : undefined}
      label={isSaved ? t("saved") : t("save")}
      icon={<Icon icon={isSaved ? Check : Bookmark} size="sm" />}
      isDisabled={isSaved || isBusy}
      onClick={save}
    />
  ) : null;
  const unsaveButton =
    isSaved && onRemove ? (
      <Button size="sm" variant="ghost" label={t("unsave")} isDisabled={isBusy} onClick={onRemove} />
    ) : null;

  if (sheet) {
    return (
      // Holding the focus on a press keeps the keyboard, so a button does not move from under it.
      <div
        className="flex min-h-0 flex-1 flex-col"
        onMouseDown={(event) => {
          if (isTyping && (event.target as HTMLElement).closest("button")) event.preventDefault();
        }}
      >
        <div className="flex shrink-0 flex-col gap-1 border-b border-border px-4 pt-3 pb-2">
          <div className="flex items-center gap-2">
            <p lang={language} className="min-w-0 text-2xl font-semibold break-words text-fg">
              {word}
            </p>
            {found ? <Badge variant="neutral" label={t(`wordClass.${found.wordClass}`)} /> : null}
            <span className="ml-auto flex shrink-0 items-center">
              {listenButton}
              <Button
                variant="ghost"
                isIconOnly
                label={t("close")}
                icon={<Icon icon={X} size="sm" />}
                onClick={sheet.close}
              />
            </span>
          </div>
          <SentenceLine sentence={sentence} word={word} language={language} />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-3">
          {reading ? <p className="text-sm text-fg-muted">{reading}</p> : null}
          {meaningBlock}
          {hasField ? (
            <TextArea
              ref={field}
              label={t("ownMeaning")}
              value={meaning}
              onChange={setTyped}
              placeholder={t("ownMeaningPlaceholder")}
              rows={2}
              width="100%"
              enterKeyHint={ENTER_KEY_HINT}
              onKeyDown={handleKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              controlClassName="[&_textarea]:max-h-26 [&_textarea]:resize-none [&_textarea]:text-base"
            />
          ) : null}
        </div>
        <div
          className={cn(
            "flex shrink-0 flex-col gap-2 px-4 pt-2",
            isTyping ? "pb-2" : "pb-[max(0.75rem,env(safe-area-inset-bottom))]",
          )}
        >
          {saveButton}
          {isTyping ? null : (
            <>
              <div className="grid grid-cols-2 gap-2">
                {noteButton}
                {replayButton}
              </div>
              {unsaveButton}
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="flex items-center justify-between gap-2">
          <p lang={language} className="text-lg font-semibold break-words text-fg">
            {word}
          </p>
          {listenButton}
        </div>
        {found ? (
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-fg-muted">
            {reading}
            <span className="text-xs">{t(`wordClass.${found.wordClass}`)}</span>
          </p>
        ) : null}
        <p lang={language} className="mt-1 text-sm text-fg-muted">
          {sentence}
        </p>
      </div>
      {meaningBlock}
      {hasField ? (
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
        {saveButton}
        {unsaveButton}
        {noteButton}
        {replayButton}
      </div>
    </div>
  );
}
