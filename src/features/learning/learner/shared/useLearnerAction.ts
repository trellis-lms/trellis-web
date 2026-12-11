"use client";
import { useRef, useState } from "react";
import { LEARNER_ACTION_DELAY } from "@/entities/learning/preview/learnerPreview.constants";
import type {
  LearnerWorkflowCommand,
  LearnerWorkflowResult,
} from "@/entities/learning/preview/learnerWorkflow.types";
import type { LearnerError } from "@/entities/learning/preview/learnerPreview.types";
import { useLearnerPreview } from "./LearnerPreviewContext";
export function useLearnerAction() {
  const preview = useLearnerPreview();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<LearnerError | null>(null);
  const busy = useRef(false);
  const sequence = useRef(0);
  async function run(command: LearnerWorkflowCommand): Promise<LearnerWorkflowResult | undefined> {
    if (busy.current) return;
    busy.current = true;
    const token = ++sequence.current;
    setPending(true);
    setError(null);
    try {
      await new Promise((resolve) => setTimeout(resolve, LEARNER_ACTION_DELAY));
      if (sequence.current !== token) return;
      const result = preview.runWorkflow(command, preview.generation);
      if (!result.ok) setError(result.error);
      return result;
    } finally {
      if (sequence.current === token) {
        busy.current = false;
        setPending(false);
      }
    }
  }
  return {
    run,
    pending,
    error,
    clearError: () => setError(null),
    cancel: () => {
      sequence.current += 1;
      busy.current = false;
      setPending(false);
    },
  };
}
