"use client";
import { recordSessionGradeActivity } from "@/entities/instructor/sessions/sessionGradeActivity.preview";
import { useEffect, useRef, useState } from "react";
import {
  createInstructorModel,
  createGuestInstructorModel,
  createBlankInstructorModel,
} from "@/entities/instructor/model/instructor.fixtures";
import { recordModelActivity } from "@/entities/instructor/learners/learnerManagement.preview";
import {
  MOCK_CONTENT_NAMESPACE_PREFIX,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
} from "@/entities/instructor/model/instructor.constants";
import type {
  InstructorActor,
  InstructorModel,
  InstructorOutcome,
  InstructorPersona,
} from "@/entities/instructor/model/instructor.types";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { teachingActor } from "@/entities/learning/assessment/runtimeActor";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { CLASS_CLOCKS } from "@/entities/instructor/groups/teachingGroups.constants";
import { randomId } from "@/shared/lib/id";
import { isPastDeadline } from "@/entities/learning/assessment/assessmentDeadline";
import { attemptClockNow } from "@/features/learning/shared/assessment/attemptClock";
import {
  INSTRUCTOR_PREVIEW_STORAGE,
  clearInstructorSnapshot,
  readInstructorSnapshot,
  writeInstructorSnapshot,
} from "@/entities/instructor/model/instructorPreviewStorage";
type FailedGeneration = { ok: false; error: typeof INSTRUCTOR_ERRORS.CONFLICT };
const EMPTY_BANKS: Record<ContentArea, string> = {
  [CONTENT_AREAS.TEACHING]: "",
};

/** How often open papers are checked against their deadlines. */
const SETTLE_EVERY_MS = 5_000;

export function useInstructorModel() {
  const user = useAuthenticatedUser();
  // The saved sample is read once, lazily: localStorage is a browser-only external system.
  const [saved] = useState(() => (user ? readInstructorSnapshot() : null));
  const [classNow, setClassNowState] = useState<string>(saved?.classNow ?? CLASS_CLOCKS.INITIAL);
  const [selectedBanks, setSelectedBanks] = useState<Record<ContentArea, string>>({
    ...EMPTY_BANKS,
    ...saved?.selectedBanks,
  });
  const [model, setModelState] = useState(
      () =>
        saved?.model ??
        (user
          ? createInstructorModel(randomId(MOCK_CONTENT_NAMESPACE_PREFIX))
          : createGuestInstructorModel()),
    ),
    // The only teacher is the signed-in owner, so the persona never changes after sign-in.
    persona: InstructorPersona = INSTRUCTOR_PERSONAS.PERSONAL,
    [outcome, setOutcomeState] = useState<InstructorOutcome>(INSTRUCTOR_OUTCOMES.SUCCESS),
    [generation, setGeneration] = useState(0);
  useEffect(() => {
    if (!user) return;
    writeInstructorSnapshot({
      version: INSTRUCTOR_PREVIEW_STORAGE.VERSION,
      model,
      classNow,
      selectedBanks,
    });
  }, [user, model, classNow, selectedBanks]);
  const clock = useRef(classNow);
  const current = useRef(model),
    actor = useRef<InstructorPersona>(persona),
    nextOutcome = useRef(outcome),
    epoch = useRef(generation);
  // A paper whose time has run out is handed in even if nobody is on it. A timer is an external
  // system, so an effect drives it; the grading code loads only once there is something to hand in.
  useEffect(() => {
    if (!user) return;
    const nowFor = (attemptId: string) => attemptClockNow(attemptId, clock.current);
    const settle = async () => {
      if (!current.current.assessmentAttempts.some((attempt) => isPastDeadline(attempt, nowFor))) return;
      const { handInDueAttempts } = await import("@/entities/learning/assessment/assessmentHandIn.preview");
      const next = handInDueAttempts(current.current, nowFor);
      if (next === current.current) return;
      current.current = next;
      setModelState(next);
    };
    void settle();
    const timer = setInterval(() => void settle(), SETTLE_EVERY_MS);
    return () => clearInterval(timer);
  }, [user]);
  function invalidate() {
    epoch.current += 1;
    setGeneration(epoch.current);
  }
  function setClassNow(value: string) {
    if (!Number.isFinite(Date.parse(value))) return;
    clock.current = value;
    setClassNowState(value);
    invalidate();
  }
  function setOutcome(value: InstructorOutcome) {
    nextOutcome.current = value;
    setOutcomeState(value);
  }
  function commit(next: InstructorModel, commandActor = getActor()) {
    const recorded = recordSessionGradeActivity(
      current.current,
      recordModelActivity(current.current, next, commandActor.persona, commandActor.displayName),
      commandActor.persona,
    );
    current.current = recorded;
    setModelState(recorded);
  }
  function getActor(): InstructorActor {
    return teachingActor(actor.current, user, clock.current, nextOutcome.current);
  }
  /** One serialized boundary owns generation checks, scenario consumption and committed audit. */
  function run<Command, Result extends { ok: boolean; model?: InstructorModel }>(
    command: Command,
    expectedGeneration: number,
    transition: (model: InstructorModel, command: Command, actor: InstructorActor) => Result,
    commandActor = getActor(),
  ): Result | FailedGeneration {
    if (expectedGeneration !== epoch.current) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    const result = transition(current.current, command, commandActor);
    setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
    if (result.ok && result.model) commit(result.model, commandActor);
    return result;
  }
  /** Swaps the whole sample, the saved copy included, as the reset and "new account" controls do. */
  function replace(next: InstructorModel) {
    clearInstructorSnapshot();
    setClassNow(CLASS_CLOCKS.INITIAL);
    setSelectedBanks(EMPTY_BANKS);
    current.current = next;
    setModelState(next);
    setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
    invalidate();
  }
  return {
    classNow,
    setClassNow,
    selectedBanks,
    selectBank: (area: ContentArea, bankId: string) =>
      setSelectedBanks((previous) => ({ ...previous, [area]: bankId })),
    model,
    persona,
    outcome,
    generation,
    setOutcome,
    run,
    commit,
    invalidate,
    getModel: () => current.current,
    getNow: () => clock.current,
    getActor,
    getGeneration: () => epoch.current,
    reset: () => replace(createInstructorModel(randomId(MOCK_CONTENT_NAMESPACE_PREFIX))),
    startBlank: () => replace(createBlankInstructorModel(randomId(MOCK_CONTENT_NAMESPACE_PREFIX))),
  };
}
export type InstructorPreviewStore = ReturnType<typeof useInstructorModel>;
