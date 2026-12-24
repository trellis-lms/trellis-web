"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { DECK_KINDS, REVIEW_ACTIONS } from "@/entities/learning/review/review.constants";
import type { ReviewAction, ReviewDeck, WordTopic } from "@/entities/learning/review/review.types";
import { useDeckLabel } from "../shared/useDeckLabel";
import { TopicSelector } from "./topics/TopicSelector";

type Props = {
  count: number;
  /** A sentence stays with its video, so moving needs at least one word. */
  canMove: boolean;
  decks: readonly ReviewDeck[];
  onAction: (action: ReviewAction) => void;
  /** Left out where cards have no other deck to go to; the selector is then not shown. */
  onMove?: (deckId: string) => void;
  onTopic: (topic: WordTopic) => void;
  onClear: () => void;
};

/** What can be done to the selected cards. Deleting also removes their history, so it asks with the count first. */
export function BulkBar({ count, canMove, decks, onAction, onMove, onTopic, onClear }: Props) {
  const t = useTranslations("learnerReview.wordList.bulk"),
    deckLabel = useDeckLabel();
  const [confirming, setConfirming] = useState(false);
  return (
    <div
      role="region"
      aria-label={t("label")}
      className="flex min-w-0 flex-wrap items-center gap-2 rounded-card border border-border bg-info-subtle p-3"
    >
      <p role="status" className="mr-2 text-sm font-medium">
        {t("selected", { count })}
      </p>
      <Button
        size="sm"
        variant="secondary"
        label={t("suspend")}
        onClick={() => onAction(REVIEW_ACTIONS.SUSPEND)}
      />
      <Button
        size="sm"
        variant="secondary"
        label={t("resume")}
        onClick={() => onAction(REVIEW_ACTIONS.RESUME)}
      />
      <Button size="sm" variant="secondary" label={t("bury")} onClick={() => onAction(REVIEW_ACTIONS.BURY)} />
      <Button
        size="sm"
        variant="secondary"
        label={t("reset")}
        onClick={() => onAction(REVIEW_ACTIONS.RESET)}
      />
      {onMove ? (
        <Selector
          label={t("move")}
          isLabelHidden
          size="sm"
          variant="secondary"
          isDisabled={!canMove}
          placeholder={t("move")}
          onChange={onMove}
          // Cards leave an exam deck by being moved, but nothing is moved into one: a deck of an exam holds only that exam's terms.
          options={decks
            .filter((deck) => deck.kind !== DECK_KINDS.VIDEO)
            .map((deck) => ({ value: deck.id, label: deckLabel(deck) }))}
        />
      ) : null}
      <TopicSelector
        variant="secondary"
        isLabelHidden
        isDisabled={!canMove}
        label={t("topic")}
        placeholder={t("topic")}
        onChange={onTopic}
      />
      <Button size="sm" variant="destructive" label={t("delete")} onClick={() => setConfirming(true)} />
      <Button size="sm" variant="ghost" label={t("clear")} onClick={onClear} />
      <AlertDialog
        isOpen={confirming}
        onOpenChange={setConfirming}
        title={t("deleteTitle", { count })}
        description={t("deleteNote", { count })}
        actionLabel={t("deleteConfirm", { count })}
        cancelLabel={t("cancel")}
        onAction={() => {
          setConfirming(false);
          onAction(REVIEW_ACTIONS.DELETE);
        }}
      />
    </div>
  );
}
