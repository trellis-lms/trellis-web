"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { videoLessonsApi } from "@/entities/videoLessons/videoLessons.api";
import { VIDEO_LESSON_ERROR_CODES } from "@/entities/videoLessons/videoLessons.constants";
import { toLessonBody, toLessonDraft } from "@/entities/videoLessons/videoLessons.mappers";
import type { LessonContentBody, VideoLessonDto } from "@/entities/videoLessons/videoLessons.types";
import { ApiError } from "@/shared/api/apiError";
import { isOutcomeUnknown } from "@/shared/hooks/useAttemptKey";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { useLatest } from "@/shared/hooks/useLatest";

/** A lesson is sent whole, so a pause in the typing is awaited before it goes. */
const AUTOSAVE_MS = 2_000;
const RETRY_MS = 8_000;

export const DRAFT_PHASES = {
  IDLE: "idle",
  /** Edited, or on its way to the server. */
  SAVING: "saving",
  FAILED: "failed",
  /** Somebody saved the lesson from another page: nothing more is written from this one. */
  CONFLICT: "conflict",
} as const;
export type DraftPhase = (typeof DRAFT_PHASES)[keyof typeof DRAFT_PHASES];

const isStale = (error: unknown) => ApiError.is(error, VIDEO_LESSON_ERROR_CODES.VERSION_MISMATCH);
const isSame = (a: LessonContentBody, b: LessonContentBody) => JSON.stringify(a) === JSON.stringify(b);

/**
 * The lesson being edited, saved as a draft by itself. One request runs at a time and each carries the
 * version the last one returned, so two saves of this page never look like two teachers.
 */
export function useLiveLessonDraft(lesson: VideoLessonDto, initial: VideoLessonDraft) {
  const [content, setContent] = useState(initial);
  const [phase, setPhase] = useState<DraftPhase>(DRAFT_PHASES.IDLE);
  const [savedAt, setSavedAt] = useState(lesson.draftSavedAt);
  const latest = useRef(initial);
  const version = useRef(lesson.version);
  const isDirty = useRef(false);
  const isClosed = useRef(false);
  const running = useRef<Promise<void> | null>(null);
  /** Sent without an answer: the server may have kept any of them and moved its version on. */
  const unanswered = useRef<LessonContentBody[]>([]);

  /**
   * Runs a write against the version this page knows. When that is stale because of our own save whose
   * answer was lost, goes on from the version that save made; any other content is somebody else's.
   */
  async function write<T>(act: (version: number) => Promise<T>): Promise<T> {
    try {
      return await act(version.current);
    } catch (error) {
      if (!isStale(error) || !unanswered.current.length) throw error;
      const stored = await videoLessonsApi.lesson(lesson.id);
      const kept = stored.draft && toLessonBody(toLessonDraft(stored.draft));
      if (!kept || !unanswered.current.some((body) => isSame(body, kept))) throw error;
      version.current = stored.version;
      return act(version.current);
    }
  }

  async function put(body: LessonContentBody) {
    try {
      return await write((current) => videoLessonsApi.saveDraft(lesson.id, current, body));
    } catch (error) {
      if (isOutcomeUnknown(error) && !unanswered.current.some((sent) => isSame(sent, body)))
        unanswered.current.push(body);
      throw error;
    }
  }

  async function saveUntilClean() {
    if (isClosed.current) return;
    while (isDirty.current && !isClosed.current) {
      isDirty.current = false;
      try {
        const saved = await put(toLessonBody(latest.current));
        unanswered.current = [];
        version.current = saved.version;
        setSavedAt(saved.draftSavedAt);
      } catch (error) {
        isDirty.current = true;
        setPhase(isStale(error) ? DRAFT_PHASES.CONFLICT : DRAFT_PHASES.FAILED);
        if (isStale(error)) isClosed.current = true;
        else if (isOutcomeUnknown(error)) retry();
        return;
      }
    }
    setPhase(DRAFT_PHASES.IDLE);
  }
  function flush(): Promise<void> {
    running.current ??= saveUntilClean().finally(() => {
      running.current = null;
    });
    return running.current;
  }
  const flushRef = useLatest(flush);
  const autosave = useDebouncedCallback(() => void flush(), AUTOSAVE_MS);
  const retry = useDebouncedCallback(() => void flush(), RETRY_MS);

  /** Takes the next content, or a change of whatever the content is by then. */
  const change = useCallback(
    (next: VideoLessonDraft | ((current: VideoLessonDraft) => VideoLessonDraft)) => {
      const value = typeof next === "function" ? next(latest.current) : next;
      if (value === latest.current || isClosed.current) return;
      latest.current = value;
      isDirty.current = true;
      setContent(value);
      setPhase(DRAFT_PHASES.SAVING);
      autosave();
    },
    [autosave],
  );

  /** Runs the save or the drop that ends the editing, after the request already on its way. */
  async function finish<T>(act: (version: number) => Promise<T>): Promise<T> {
    autosave.cancel();
    retry.cancel();
    isClosed.current = true;
    await running.current;
    try {
      return await write(act);
    } catch (error) {
      if (isStale(error)) setPhase(DRAFT_PHASES.CONFLICT);
      else {
        isClosed.current = false;
        if (isDirty.current) autosave();
      }
      throw error;
    }
  }

  const isUnsaved = phase !== DRAFT_PHASES.IDLE;
  // Closing the tab is outside React, and a lesson is too large for a request that outlives the page.
  useEffect(() => {
    if (!isUnsaved) return undefined;
    const warn = (event: BeforeUnloadEvent) => {
      if (!isClosed.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isUnsaved]);
  // Leaving by a link keeps the document, so the last change can still be sent.
  useEffect(() => () => void flushRef.current(), [flushRef]);

  return { content, change, phase, savedAt, finish };
}
