"use client";
import { useEffect, useRef, useState } from "react";
import { RUNTIME_ACTIONS as A } from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { LearnerDelivery } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import type {
  RuntimeError,
  RuntimeResponse,
  SubmitKind,
} from "@/entities/learning/assessment/assessmentRuntime.types";
import { useWorkspaceNavigation } from "../WorkspaceNavigationContext";
import { useAssessmentRuntime } from "./AssessmentRuntimeContext";

/** How long after the last change the answers are saved by themselves. */
const AUTOSAVE_DELAY_MS = 1_000;
const DRAFT_KEY = "examAnswers";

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
    [storedText, setStoredText] = useState(() => JSON.stringify(responses)),
    [hasSaved, setHasSaved] = useState(false);
  const unsaved = JSON.stringify(responses) !== storedText;
  const navigation = useWorkspaceNavigation();
  // What the timer and the queue read: a render's own values are stale by the time they run.
  const latest = useRef(responses);
  const revision = useRef(attempt.revision ?? 0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    // A recorded leave moves the revision on too.
    revision.current = Math.max(revision.current, attempt.revision ?? 0);
  }, [attempt.revision]);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Closing or reloading the tab is outside React, and would drop what is not saved yet.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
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
    latest.current = latest.current.map((r) => (r.revisionId === value.revisionId ? value : r));
    setResponses(latest.current);
    navigation?.markDirty(DRAFT_KEY, true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void apply(A.SAVE), AUTOSAVE_DELAY_MS);
  }
  async function send(kind: typeof A.SAVE | typeof A.SUBMIT, submitKind?: SubmitKind): Promise<boolean> {
    const sent = latest.current;
    setError(null);
    const result = await runtime.run(
      {
        kind,
        sessionId: session.id,
        attemptId: attempt.id,
        expectedRevision: revision.current,
        responses: sent,
        ...(submitKind ? { submitKind } : {}),
      },
      runtime.generation,
    );
    if (!result.ok) {
      setError(result.error);
      return false;
    }
    revision.current += 1;
    setStoredText(JSON.stringify(sent));
    setHasSaved(kind === A.SAVE);
    // Something typed while this was on its way is still unsaved.
    if (latest.current === sent) navigation?.markDirty(DRAFT_KEY, false);
    return true;
  }
  /** Resolves true when the command went through. Saves and the hand-in go one after another. */
  async function apply(kind: typeof A.SAVE | typeof A.SUBMIT, submitKind?: SubmitKind): Promise<boolean> {
    clearTimeout(timer.current);
    // Only a hand-in locks the paper: saving goes on while the taker keeps answering.
    if (kind === A.SUBMIT) setBusy(true);
    const next = queue.current.then(() => send(kind, submitKind));
    queue.current = next.catch(() => false);
    const ok = await next;
    if (kind === A.SUBMIT) setBusy(false);
    return ok;
  }
  return {
    responses,
    answered,
    answeredIds,
    busy,
    error,
    unsaved,
    saved: hasSaved && !unsaved,
    change,
    apply,
  };
}

function sameOrder(response: RuntimeResponse, attempt: ActiveAttempt) {
  const given = attempt.questions
    ?.find((q) => q.revisionId === response.revisionId)
    ?.ordering?.items.map((i) => i.id)
    .join();
  return given !== undefined && given === response.orderedIds?.join();
}
