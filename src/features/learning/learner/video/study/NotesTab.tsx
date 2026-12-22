"use client";

import { useTranslations } from "next-intl";
import { VIDEO_LIBRARY_ERROR_MESSAGES } from "@/entities/learning/videoStudy/library/videoLibrary.constants";
import {
  useAddVideoNote,
  useDeleteVideoNote,
  useUpdateVideoNote,
  useVideoNotes,
} from "@/entities/learning/videoStudy/library/videoLibrary.queries";
import { getApiErrorMessage } from "@/shared/api/errors";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { NotesPanel } from "../components/NotesPanel";

type Props = {
  videoId: string;
  positionMs: number;
  /** A word the learner chose to write about. */
  draftSeed: string;
  onSeek: (atMs: number) => void;
};

/** The learner's notes on this video, kept on the backend. */
export function NotesTab({ videoId, positionMs, draftSeed, onSeek }: Props) {
  const tAll = useTranslations();
  const notes = useVideoNotes(videoId, true);
  const addNote = useAddVideoNote(videoId);
  const updateNote = useUpdateVideoNote(videoId);
  const deleteNote = useDeleteVideoNote(videoId);
  const actionError = addNote.error ?? updateNote.error ?? deleteNote.error;
  const noteError = { codeMessages: VIDEO_LIBRARY_ERROR_MESSAGES };
  let notesState: ScreenState = SCREEN_STATES.READY;
  if (notes.isPending) notesState = SCREEN_STATES.LOADING;
  else if (notes.isError) notesState = SCREEN_STATES.ERROR;
  else if (notes.data.length === 0) notesState = SCREEN_STATES.EMPTY;

  return (
    <NotesPanel
      notes={notes.data ?? []}
      state={notesState}
      errorMessage={notes.error ? getApiErrorMessage(notes.error, tAll, noteError) : undefined}
      onRetry={() => void notes.refetch()}
      hasMore={notes.hasNextPage}
      isLoadingMore={notes.isFetchingNextPage}
      onLoadMore={() => void notes.fetchNextPage()}
      positionMs={positionMs}
      draftSeed={draftSeed}
      isAdding={addNote.isPending}
      actionError={actionError ? getApiErrorMessage(actionError, tAll, noteError) : undefined}
      onAdd={(atMs, text, onSaved) =>
        addNote.mutate({ atMs: Math.round(atMs), body: text }, { onSuccess: onSaved })
      }
      onEdit={(note, text, onSaved) =>
        updateNote.mutate({ note, body: { atMs: note.atMs, body: text } }, { onSuccess: onSaved })
      }
      onRemove={(id) => deleteNote.mutate(id)}
      onSeek={onSeek}
    />
  );
}
