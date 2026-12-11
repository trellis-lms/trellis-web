"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { StudyNote } from "@/entities/learning/videoStudy/videoStudy.types";
import { NotebookPen, Trash2 } from "@/ui/icons/lucide";
import { formatMs } from "../shared/video.format";

export type NotesPanelProps = {
  notes: readonly StudyNote[];
  positionMs: number;
  /** Text to start the note with, set when the learner chose "Note here" on a word. */
  draftSeed: string;
  onAdd: (atMs: number, text: string) => void;
  onRemove: (id: string) => void;
  onSeek: (atMs: number) => void;
};

/** Timestamped notes. They live in this visit's memory only; the empty state says what they will be for. */
export function NotesPanel({ notes, positionMs, draftSeed, onAdd, onRemove, onSeek }: NotesPanelProps) {
  const t = useTranslations("videoStudy.notes");
  const [draft, setDraft] = useState(draftSeed);
  const trimmed = draft.trim();

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!trimmed) return;
          onAdd(positionMs, trimmed);
          setDraft("");
        }}
      >
        <TextInput
          label={t("label")}
          value={draft}
          onChange={setDraft}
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
          />
        </div>
      </form>
      {notes.length === 0 ? (
        <EmptyState isCompact title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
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
              <p className="min-w-0 flex-1 text-sm break-words text-fg">{note.text}</p>
              <IconButton
                label={t("remove")}
                icon={<Icon icon={Trash2} size="sm" />}
                variant="ghost"
                size="sm"
                onClick={() => onRemove(note.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
