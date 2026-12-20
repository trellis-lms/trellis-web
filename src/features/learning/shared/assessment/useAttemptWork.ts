"use client";
import { useState } from "react";
import { RUNTIME_ACTIONS as A } from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { LearnerDelivery } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import type {
  RuntimeError,
  RuntimeResponse,
  SubmitKind,
} from "@/entities/learning/assessment/assessmentRuntime.types";
import { useAssessmentRuntime } from "./AssessmentRuntimeContext";

export type ActiveAttempt = LearnerDelivery["history"][number];

/** The answers of one open attempt and the commands that save or hand them in. */
export function useAttemptWork(session: LearnerDelivery, attempt: ActiveAttempt) {
  const runtime = useAssessmentRuntime();
  const [responses, setResponses] = useState<RuntimeResponse[]>(() =>
    (attempt.responses ?? []).map((r) => {
      const q = attempt.questions?.find((q) => q.revisionId === r.revisionId);
      return q?.ordering && !r.orderedIds?.length
        ? { ...r, orderedIds: q.ordering.items.map((i) => i.id) }
        : r;
    }),
  );
  const [busy, setBusy] = useState(false),
    [error, setError] = useState<RuntimeError | null>(null),
    [saved, setSaved] = useState(false);
  const answeredIds = new Set(
    responses
      .filter(
        (r) =>
          r.selectedOptionIds.length > 0 ||
          r.text.trim().length > 0 ||
          (r.pairs?.length ?? 0) > 0 ||
          // An ordering starts in the given order, so only a changed one counts as an answer.
          (r.orderedIds !== undefined && !sameOrder(r, attempt)),
      )
      .map((r) => r.revisionId),
  );
  const answered = answeredIds.size;
  function change(value: RuntimeResponse) {
    setResponses((rows) => rows.map((r) => (r.revisionId === value.revisionId ? value : r)));
    setSaved(false);
  }
  /** Resolves true when the command went through. */
  async function apply(kind: typeof A.SAVE | typeof A.SUBMIT, submitKind?: SubmitKind): Promise<boolean> {
    // A hand-in is never dropped for a save in flight; the store answers a stale revision with a conflict.
    if (kind === A.SAVE && busy) return false;
    setBusy(true);
    setError(null);
    const result = await runtime.run(
      {
        kind,
        sessionId: session.id,
        attemptId: attempt.id,
        expectedRevision: attempt.revision,
        responses,
        ...(submitKind ? { submitKind } : {}),
      },
      runtime.generation,
    );
    if (result.ok) setSaved(kind === A.SAVE);
    else setError(result.error);
    setBusy(false);
    return result.ok;
  }
  return { responses, answered, answeredIds, busy, error, saved, change, apply };
}

function sameOrder(response: RuntimeResponse, attempt: ActiveAttempt) {
  const given = attempt.questions
    ?.find((q) => q.revisionId === response.revisionId)
    ?.ordering?.items.map((i) => i.id)
    .join();
  return given !== undefined && given === response.orderedIds?.join();
}
