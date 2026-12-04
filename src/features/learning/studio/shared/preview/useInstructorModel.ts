"use client";
import { recordSessionGradeActivity } from "@/entities/instructor/sessions/sessionGradeActivity.preview";
import { useRef, useState } from "react";
import { createInstructorModel } from "@/entities/instructor/model/instructor.fixtures";
import { recordModelActivity } from "@/entities/instructor/learners/learnerManagement.preview";
import {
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
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
type FailedGeneration = { ok: false; error: typeof INSTRUCTOR_ERRORS.CONFLICT };
export function useInstructorModel() {
  const [model, setModelState] = useState(createInstructorModel),
    [persona, setPersonaState] = useState<InstructorPersona>(INSTRUCTOR_PERSONAS.INSTRUCTOR),
    [outcome, setOutcomeState] = useState<InstructorOutcome>(INSTRUCTOR_OUTCOMES.SUCCESS),
    [screen, setScreen] = useState<ScreenState>(SCREEN_STATES.READY),
    [generation, setGeneration] = useState(0);
  const current = useRef(model),
    actor = useRef(persona),
    nextOutcome = useRef(outcome),
    epoch = useRef(generation);
  function invalidate() {
    epoch.current += 1;
    setGeneration(epoch.current);
  }
  function setOutcome(value: InstructorOutcome) {
    nextOutcome.current = value;
    setOutcomeState(value);
  }
  function commit(next: InstructorModel) {
    const recorded = recordSessionGradeActivity(
      current.current,
      recordModelActivity(current.current, next, actor.current),
      actor.current,
    );
    current.current = recorded;
    setModelState(recorded);
  }
  /** One serialized boundary owns generation checks, scenario consumption and committed audit. */
  function run<Command, Result extends { ok: boolean; model?: InstructorModel }>(
    command: Command,
    expectedGeneration: number,
    transition: (model: InstructorModel, command: Command, actor: InstructorActor) => Result,
  ): Result | FailedGeneration {
    if (expectedGeneration !== epoch.current) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    const result = transition(current.current, command, {
      persona: actor.current,
      outcome: nextOutcome.current,
    });
    setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
    if (result.ok && result.model) commit(result.model);
    return result;
  }
  return {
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
    getActor: (): InstructorActor => ({ persona: actor.current, outcome: nextOutcome.current }),
    getGeneration: () => epoch.current,
    setPersona: (value: InstructorPersona) => {
      actor.current = value;
      setPersonaState(value);
      invalidate();
    },
    reset: () => {
      const next = createInstructorModel();
      current.current = next;
      setModelState(next);
      setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
      setScreen(SCREEN_STATES.READY);
      invalidate();
    },
  };
}
export type InstructorPreviewStore = ReturnType<typeof useInstructorModel>;
