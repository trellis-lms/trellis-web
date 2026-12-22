"use client";

import { useEffect, useRef, useState } from "react";
import { VIDEO_LESSON_ACTIONS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import { contentOf } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLesson, VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { useLatest } from "@/shared/hooks/useLatest";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";

/** Long enough to skip saving between two keystrokes, short enough that nobody waits for "saved". */
const AUTOSAVE_MS = 600;

/** The lesson being edited, kept as a draft by itself after every change and before the page goes away. */
export function useLessonDraft(lesson: VideoLesson) {
  const preview = useInstructorPreview();
  const [content, setContent] = useState<VideoLessonDraft>(
    () => lesson.pending?.content ?? contentOf(lesson),
  );
  const [isDirty, setDirty] = useState(false);
  const waiting = useRef<{ timer: number; content: VideoLessonDraft } | null>(null);

  function flush() {
    const next = waiting.current;
    if (!next) return;
    window.clearTimeout(next.timer);
    waiting.current = null;
    setDirty(false);
    preview.applyVideoLesson(
      { kind: VIDEO_LESSON_ACTIONS.SAVE_DRAFT, lessonId: lesson.id, content: next.content },
      preview.generation,
    );
  }
  const flushRef = useLatest(flush);

  /** Nothing may be written after the lesson was saved or its edits dropped. */
  function cancel() {
    if (waiting.current) window.clearTimeout(waiting.current.timer);
    waiting.current = null;
  }

  function change(next: VideoLessonDraft) {
    cancel();
    setContent(next);
    setDirty(true);
    waiting.current = {
      content: next,
      timer: window.setTimeout(() => flushRef.current(), AUTOSAVE_MS),
    };
  }

  // Closing the tab is outside React; leaving by a link unmounts. Both would lose the last change.
  useEffect(() => {
    const save = () => flushRef.current();
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [flushRef]);

  return { content, change, cancel, isDirty };
}
