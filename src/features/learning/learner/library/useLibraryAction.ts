"use client";
import { useRef, useState } from "react";
import { LEARNER_ACTION_DELAY } from "@/entities/learning/preview/learnerPreview.constants";
import type { LibraryCommand, LibraryResult } from "@/entities/learning/library/practiceLibrary.types";
import type { LearnerError } from "@/entities/learning/preview/learnerPreview.types";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
export function useLibraryAction() {
  const preview = useLearnerPreview();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<LearnerError | null>(null);
  const busy = useRef(false);
  async function run(command: LibraryCommand): Promise<LibraryResult | undefined> {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    await new Promise((resolve) => setTimeout(resolve, LEARNER_ACTION_DELAY));
    const result = preview.runLibrary(command, preview.generation);
    busy.current = false;
    setPending(false);
    if (!result.ok) setError(result.error);
    return result;
  }
  return { run, pending, error, clearError: () => setError(null) };
}
