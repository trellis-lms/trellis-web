"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { VideoNote } from "@/entities/learning/videoStudy/library/videoLibrary.api";
import { NOTE_MAX_LENGTH } from "@/entities/learning/videoStudy/library/videoLibrary.constants";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { NotebookPen, Pencil, Trash2 } from "@/ui/icons/lucide";
import { formatMs } from "../shared/video.format";

const SKELETON_ROWS = 3;

export type NotesPanelProps = {
  /** The saved notes of the video; the panel never keeps its own copy. */
  notes: readonly VideoNote[];
  state: ScreenState;
  /** Already mapped from the error code; shown when `state` is `error`. */
  errorMessage: string | undefined;
  onRetry: () => void;
  /** More notes follow the loaded ones; the backend sends them in pages. */
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  positionMs: number;
  /** Text to start the note with, set when the learner chose "Note here" on a word. */
  draftSeed: string;
  isAdding: boolean;
  /** Why the last add, edit or delete failed, already mapped from the error code. */
  actionError: string | undefined;
  /** `onSaved` runs once the backend stored the note, so a failed save keeps what was typed. */
  onAdd: (atMs: number, text: string, onSaved: () => void) => void;
  onEdit: (note: VideoNote, text: string, onSaved: () => void) => void;
  onRemove: (id: string) => void;
  onSeek: (atMs: number) => void;
};

/** Timestamped notes, kept on the backend for this learner and this video. */
export function NotesPanel({
  notes,
  state,
  errorMessage,
  onRetry,
  hasMore,
  isLoadingMore,
  onLoadMore,
  positionMs,
  draftSeed,
  isAdding,
  actionError,
  onAdd,
  onEdit,
  onRemove,
  onSeek,
}: NotesPanelProps) {
  const t = useTranslations("videoStudy.notes");
  const [draft, setDraft] = useState(draftSeed);
  const [editing, setEditing] = useState<{ id: string; text: string } | undefined>(undefined);
  const trimmed = draft.trim();

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!trimmed) return;
          onAdd(positionMs, trimmed, () => setDraft(""));
        }}
      >
        <TextInput
          label={t("label")}
          value={draft}
          onChange={(value) => setDraft(value.slice(0, NOTE_MAX_LENGTH))}
          placeholder={t("placeholder")}
          width="100%"
          autoComplete="off"
        />
        <div>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            label={t("addAt", { time: formatMs(positionMs) })}
            icon={<Icon icon={NotebookPen} size="sm" />}
            isDisabled={!trimmed}
            isLoading={isAdding}
          />
        </div>
      </form>
      {actionError ? (
        <p role="alert" className="text-sm text-danger">
          {actionError}
        </p>
      ) : null}
      {state === SCREEN_STATES.LOADING ? (
        <div role="status" aria-busy="true" aria-label={t("loading")} className="flex flex-col gap-2">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <Skeleton key={index} className="h-10 w-full rounded-control" />
          ))}
        </div>
      ) : null}
      {state === SCREEN_STATES.ERROR ? (
        <ErrorState
          title={t("errorTitle")}
          description={errorMessage}
          retryLabel={t("retry")}
          onRetry={onRetry}
        />
      ) : null}
      {state === SCREEN_STATES.EMPTY ? (
        <EmptyState isCompact title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : null}
      {state === SCREEN_STATES.READY ? (
        <ul className="divide-y divide-border rounded-card border border-border bg-surface">
          {notes.map((note) => (
            <li key={note.id} className="flex items-start gap-2 px-3 py-2">
              <button
                type="button"
                onClick={() => onSeek(note.atMs)}
                aria-label={t("seekTo", { time: formatMs(note.atMs) })}
                className="shrink-0 rounded-control px-1 py-0.5 font-mono text-xs text-fg-brand hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
              >
                {formatMs(note.atMs)}
              </button>
              {editing?.id === note.id ? (
                <form
                  className="flex min-w-0 flex-1 flex-col gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const text = editing.text.trim();
                    if (text) onEdit(note, text, () => setEditing(undefined));
                  }}
                >
                  <TextInput
                    label={t("editLabel")}
                    isLabelHidden
                    value={editing.text}
                    onChange={(value) => setEditing({ id: note.id, text: value.slice(0, NOTE_MAX_LENGTH) })}
                    width="100%"
                    autoComplete="off"
                  />
                  <div className="flex gap-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      label={t("save")}
                      isDisabled={editing.text.trim() === ""}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      label={t("cancel")}
                      onClick={() => setEditing(undefined)}
                    />
                  </div>
                </form>
              ) : (
                <>
                  <p className="min-w-0 flex-1 text-sm break-words text-fg">{note.body}</p>
                  <IconButton
                    label={t("edit")}
                    icon={<Icon icon={Pencil} size="sm" />}
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditing({ id: note.id, text: note.body })}
                  />
                  <IconButton
                    label={t("remove")}
                    icon={<Icon icon={Trash2} size="sm" />}
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemove(note.id)}
                  />
                </>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {state === SCREEN_STATES.READY && hasMore ? (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            size="sm"
            label={t("loadMore")}
            isLoading={isLoadingMore}
            onClick={onLoadMore}
          />
        </div>
      ) : null}
    </div>
  );
}
