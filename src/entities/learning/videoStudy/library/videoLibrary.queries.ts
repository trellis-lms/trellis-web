"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useRef } from "react";
import { isOutcomeUnknown } from "@/shared/hooks/useAttemptKey";
import { randomId } from "@/shared/lib/id";
import { LIBRARY_MEMBERSHIP_SIZE, LIBRARY_PAGE_SIZE, NOTES_PAGE_SIZE } from "./videoLibrary.constants";
import {
  videoLibraryApi,
  type ImportLibraryBody,
  type LibraryVideo,
  type OpenLibraryVideoBody,
  type VideoNote,
  type VideoNoteBody,
  type VideoNotePage,
} from "./videoLibrary.api";

/** Query keys of the saved library; invalidate `videoLibraryKeys.all` to clear all of it. */
export const videoLibraryKeys = {
  all: ["videoLibrary"] as const,
  list: () => [...videoLibraryKeys.all, "list"] as const,
  detail: (videoId: string) => [...videoLibraryKeys.all, "detail", videoId] as const,
  notes: (videoId: string) => [...videoLibraryKeys.all, "notes", videoId] as const,
};

/** Keyset pages of the recent videos, most recently opened first. */
export function useLibraryVideos() {
  return useInfiniteQuery({
    queryKey: videoLibraryKeys.list(),
    queryFn: ({ signal, pageParam }) => videoLibraryApi.list(LIBRARY_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
  });
}

/**
 * The ids of the most recently opened videos, in one read of the largest page: for leaving them out
 * of suggestions without walking the whole library. Its key is below the list's, so what makes the
 * list stale makes this stale too.
 */
export function useOpenedVideoIds() {
  return useQuery({
    queryKey: [...videoLibraryKeys.list(), "openedIds"],
    queryFn: async ({ signal }) => {
      const page = await videoLibraryApi.list(LIBRARY_MEMBERSHIP_SIZE, undefined, signal);
      return page.items.map((video) => video.videoId);
    },
  });
}

/** One library entry; a 404 means the learner has not opened (or has removed) the video. */
export function useLibraryVideo(videoId: string, isEnabled = true) {
  return useQuery({
    queryKey: videoLibraryKeys.detail(videoId),
    queryFn: ({ signal }) => videoLibraryApi.detail(videoId, signal),
    enabled: isEnabled,
  });
}

/** Marks the list stale without refetching it while it is not on screen. */
function markListStale(queryClient: ReturnType<typeof useQueryClient>) {
  return queryClient.invalidateQueries({ queryKey: videoLibraryKeys.list(), refetchType: "none" });
}

export function useOpenLibraryVideo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { videoId: string; body: OpenLibraryVideoBody }) =>
      videoLibraryApi.open(input.videoId, input.body),
    onSuccess: (entry: LibraryVideo) => {
      queryClient.setQueryData(videoLibraryKeys.detail(entry.videoId), entry);
      void markListStale(queryClient);
    },
  });
}

/** Fire-and-forget: a lost save only costs a few seconds of resume, so errors are not shown. */
export function useSaveVideoPosition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { videoId: string; positionMs: number; keepalive: boolean }) =>
      videoLibraryApi.savePosition(input.videoId, input.positionMs, input.keepalive),
    onSuccess: (_result, input) => {
      queryClient.setQueryData<LibraryVideo>(videoLibraryKeys.detail(input.videoId), (entry) =>
        entry ? { ...entry, resumePositionMs: input.positionMs } : entry,
      );
      void markListStale(queryClient);
    },
  });
}

export function useRemoveLibraryVideo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (videoId: string) => videoLibraryApi.remove(videoId),
    onSuccess: (_result, videoId) => {
      queryClient.removeQueries({ queryKey: videoLibraryKeys.detail(videoId) });
      void queryClient.invalidateQueries({ queryKey: videoLibraryKeys.list() });
    },
  });
}

export function useImportVideoLibrary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ImportLibraryBody) => videoLibraryApi.importLibrary(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: videoLibraryKeys.all }),
  });
}

/** The loaded pages of one video's notes, as the infinite query caches them. */
type NotePages = InfiniteData<VideoNotePage, string | undefined>;

/**
 * Keyset pages of one video's notes in timeline order; `data` is the notes loaded so far.
 * `isEnabled` lets a screen read the notes only once the learner opens them.
 */
export function useVideoNotes(videoId: string, isEnabled = true) {
  return useInfiniteQuery({
    queryKey: videoLibraryKeys.notes(videoId),
    queryFn: ({ signal, pageParam }) => videoLibraryApi.notes(videoId, NOTES_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    enabled: isEnabled,
  });
}

/** Timeline order, as the backend sends them. */
function byTimeline(left: VideoNote, right: VideoNote): number {
  return left.atMs - right.atMs || Number(left.id) - Number(right.id);
}

function replacePageItems(pages: NotePages, pageIndex: number, items: VideoNote[]): NotePages {
  return {
    ...pages,
    pages: pages.pages.map((page, index) => (index === pageIndex ? { ...page, items } : page)),
  };
}

/**
 * Puts a new note into the page whose range holds it. A note that sorts after everything loaded
 * while more pages follow is left out: the next page the learner loads brings it, and adding it
 * here would show it twice.
 */
function withNote(pages: NotePages, note: VideoNote): NotePages {
  const lastIndex = pages.pages.length - 1;
  const last = pages.pages[lastIndex];
  const lastItem = last?.items.at(-1);
  if (!last) return pages;
  if (last.hasNext && lastItem && byTimeline(note, lastItem) > 0) return pages;
  const target = pages.pages.findIndex((page) => {
    const tail = page.items.at(-1);
    return !tail || byTimeline(note, tail) <= 0;
  });
  const index = target === -1 ? lastIndex : target;
  const page = pages.pages[index];
  return page ? replacePageItems(pages, index, [...page.items, note].toSorted(byTimeline)) : pages;
}

function withoutNote(pages: NotePages, id: string): NotePages {
  return {
    ...pages,
    pages: pages.pages.map((page) => ({ ...page, items: page.items.filter((note) => note.id !== id) })),
  };
}

function withReplacedNote(pages: NotePages, updated: VideoNote): NotePages {
  return {
    ...pages,
    pages: pages.pages.map((page) => ({
      ...page,
      items: page.items.map((note) => (note.id === updated.id ? updated : note)),
    })),
  };
}

function useNotesCache(videoId: string) {
  const queryClient = useQueryClient();
  return (change: (pages: NotePages) => NotePages) =>
    queryClient.setQueryData<NotePages>(videoLibraryKeys.notes(videoId), (pages) =>
      pages ? change(pages) : pages,
    );
}

/**
 * Adds a note. A retry after an unknown outcome (no answer, a server fault) reuses the same
 * `Idempotency-Key`, so the server stores it once; a different note gets a new key.
 */
export function useAddVideoNote(videoId: string) {
  const patchNotes = useNotesCache(videoId);
  const attempt = useRef<{ signature: string; key: string } | null>(null);
  return useMutation({
    mutationFn: (body: VideoNoteBody) => {
      const signature = `${body.atMs}:${body.body}`;
      if (attempt.current?.signature !== signature) {
        attempt.current = { signature, key: randomId("note-") };
      }
      return videoLibraryApi.addNote(videoId, body, attempt.current.key);
    },
    onSuccess: (note: VideoNote) => {
      attempt.current = null;
      patchNotes((pages) => withNote(pages, note));
    },
    onError: (error) => {
      if (!isOutcomeUnknown(error)) attempt.current = null;
    },
  });
}

export function useUpdateVideoNote(videoId: string) {
  const queryClient = useQueryClient();
  const patchNotes = useNotesCache(videoId);
  return useMutation({
    mutationFn: (input: { note: VideoNote; body: VideoNoteBody }) =>
      videoLibraryApi.updateNote(input.note, input.body),
    onSuccess: (updated: VideoNote, input) => {
      // A moved note may now belong to another page, so only a same-place edit is patched in.
      if (updated.atMs === input.note.atMs) patchNotes((pages) => withReplacedNote(pages, updated));
      else void queryClient.invalidateQueries({ queryKey: videoLibraryKeys.notes(videoId) });
    },
    // Another tab changed or deleted it: show what is stored now rather than overwrite it.
    onError: () => queryClient.invalidateQueries({ queryKey: videoLibraryKeys.notes(videoId) }),
  });
}

export function useDeleteVideoNote(videoId: string) {
  const patchNotes = useNotesCache(videoId);
  return useMutation({
    mutationFn: (id: string) => videoLibraryApi.deleteNote(id),
    onSuccess: (_result, id) => patchNotes((pages) => withoutNote(pages, id)),
  });
}
