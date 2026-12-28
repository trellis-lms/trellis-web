"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Bookmark, Check, NotebookPen, Volume2 } from "@/ui/icons/lucide";

export type WordPopoverContentProps = {
  word: string;
  sentence: string;
  /** Glossary meaning in the UI language, when the fixture has one. */
  glossaryMeaning: string | undefined;
  isSaved: boolean;
  /** A save or un-save is on its way. */
  isBusy?: boolean;
  /** Left out where words cannot be saved (My learning is off). */
  onSave?: ((meaning: string) => void) | undefined;
  /** Takes the word back off; left out where a saved word cannot be taken back here. */
  onRemove?: (() => void) | undefined;
  onNote: () => void;
  onReplay: () => void;
};

/**
 * What a clicked word shows. There is no dictionary yet (decision D4): a few fixture words have a
 * meaning; for the others the learner writes their own, which is saved with the word.
 */
export function WordPopoverContent({
  word,
  sentence,
  glossaryMeaning,
  isSaved,
  isBusy = false,
  onSave,
  onRemove,
  onNote,
  onReplay,
}: WordPopoverContentProps) {
  const t = useTranslations("videoStudy.popover");
  const [ownMeaning, setOwnMeaning] = useState("");

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-lg font-semibold text-fg">{word}</p>
        <p className="mt-1 text-sm text-fg-muted">{sentence}</p>
      </div>
      {glossaryMeaning ? (
        <p className="rounded-control bg-info-subtle px-3 py-2 text-sm text-fg">{glossaryMeaning}</p>
      ) : onSave ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-fg-muted">{t("noDictionary")}</p>
          <TextInput
            label={t("ownMeaning")}
            size="sm"
            value={ownMeaning}
            onChange={setOwnMeaning}
            placeholder={t("ownMeaningPlaceholder")}
            width="100%"
          />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {onSave ? (
          <Button
            size="sm"
            variant="primary"
            label={isSaved ? t("saved") : t("save")}
            icon={<Icon icon={isSaved ? Check : Bookmark} size="sm" />}
            isDisabled={isSaved || isBusy}
            onClick={() => onSave(glossaryMeaning ?? ownMeaning.trim())}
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
          icon={<Icon icon={Volume2} size="sm" />}
          onClick={onReplay}
        />
      </div>
    </div>
  );
}
