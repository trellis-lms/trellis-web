"use client";
import { useRef, useState } from "react";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import {
  INSTRUCTOR_PREVIEW_STORAGE,
  readInstructorSnapshot,
  writeInstructorSnapshot,
} from "@/features/learning/studio/shared/preview/instructorPreviewStorage";

/**
 * The saved sample for a visitor who may not be signed in. The teacher's store only reads it after
 * sign-in, so the public page opens the same snapshot itself and saves every command back, which is
 * how the teacher finds the hand-in. Null when this browser never opened the sample: no round exists
 * here, so no link can open, and the seed is not worth loading for that answer.
 */
export function useExamLinkStore() {
  const [initial] = useState(readInstructorSnapshot);
  const [model, setModel] = useState<InstructorModel | null>(initial?.model ?? null);
  const current = useRef(model);
  if (!initial || !model) return null;
  function commit(next: InstructorModel) {
    current.current = next;
    setModel(next);
    writeInstructorSnapshot({
      version: INSTRUCTOR_PREVIEW_STORAGE.VERSION,
      model: next,
      classNow: initial?.classNow ?? "",
      selectedBanks: initial?.selectedBanks ?? { [CONTENT_AREAS.TEACHING]: "" },
    });
  }
  return { model, getModel: () => current.current ?? model, commit, now: initial.classNow };
}
export type ExamLinkStore = NonNullable<ReturnType<typeof useExamLinkStore>>;
