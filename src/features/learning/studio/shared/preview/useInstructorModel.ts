"use client";
import { recordSessionGradeActivity } from "@/entities/instructor/sessions/sessionGradeActivity.preview";
import { useRef, useState } from "react";
import {
  createInstructorModel,
  createGuestInstructorModel,
} from "@/entities/instructor/model/instructor.fixtures";
import { recordModelActivity } from "@/entities/instructor/learners/learnerManagement.preview";
import {
  MOCK_CONTENT_NAMESPACE_PREFIX,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
  TEACHING_CONTEXTS,
} from "@/entities/instructor/model/instructor.constants";
import type {
  InstructorActor,
  InstructorModel,
  InstructorOutcome,
  InstructorPersona,
} from "@/entities/instructor/model/instructor.types";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { teachingActor } from "@/entities/learning/assessment/runtimeActor";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { CLASS_CLOCKS } from "@/entities/instructor/groups/teachingGroups.constants";
import { randomId } from "@/shared/lib/id";
type FailedGeneration = { ok: false; error: typeof INSTRUCTOR_ERRORS.CONFLICT };
export function useInstructorModel() {
  const user = useAuthenticatedUser();
  const [classNow, setClassNowState] = useState<string>(CLASS_CLOCKS.INITIAL);
  const [selectedBanks, setSelectedBanks] = useState<Record<ContentArea, string>>({
    [CONTENT_AREAS.LEARNING]: "",
    [CONTENT_AREAS.TEACHING]: "",
  });
  const [model, setModelState] = useState(() =>
      user ? createInstructorModel(randomId(MOCK_CONTENT_NAMESPACE_PREFIX)) : createGuestInstructorModel(),
    ),
    [context, setContext] = useState<(typeof TEACHING_CONTEXTS)[keyof typeof TEACHING_CONTEXTS]>(
      TEACHING_CONTEXTS.PERSONAL,
    ),
    [persona, setPersonaState] = useState<InstructorPersona>(INSTRUCTOR_PERSONAS.PERSONAL),
    [outcome, setOutcomeState] = useState<InstructorOutcome>(INSTRUCTOR_OUTCOMES.SUCCESS),
    [screen, setScreen] = useState<ScreenState>(SCREEN_STATES.READY),
    [generation, setGeneration] = useState(0);
  const clock = useRef(classNow);
  const current = useRef(model),
    actor = useRef(persona),
    nextOutcome = useRef(outcome),
    epoch = useRef(generation);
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
  return {
    classNow,
    setClassNow,
    context,
    setContext: (value: typeof context) => {
      setContext(value);
      actor.current =
        value === TEACHING_CONTEXTS.PERSONAL ? INSTRUCTOR_PERSONAS.PERSONAL : INSTRUCTOR_PERSONAS.INSTRUCTOR;
      setPersonaState(actor.current);
      invalidate();
    },
    selectedBanks,
    selectBank: (area: ContentArea, bankId: string) =>
      setSelectedBanks((previous) => ({ ...previous, [area]: bankId })),
    model,
    persona,
    outcome,
    screen,
    generation,
    setScreen,
    setOutcome,
    run,
    commit,
    invalidate,
    getModel: () => current.current,
    getNow: () => clock.current,
    getActor,
    getGeneration: () => epoch.current,
    setPersona: (value: InstructorPersona) => {
      actor.current = value;
      setPersonaState(value);
      invalidate();
    },
    reset: () => {
      setClassNow(CLASS_CLOCKS.INITIAL);
      const next = createInstructorModel();
      setSelectedBanks({ [CONTENT_AREAS.LEARNING]: "", [CONTENT_AREAS.TEACHING]: "" });
      current.current = next;
      setModelState(next);
      setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
      setScreen(SCREEN_STATES.READY);
      invalidate();
    },
  };
}
export type InstructorPreviewStore = ReturnType<typeof useInstructorModel>;
