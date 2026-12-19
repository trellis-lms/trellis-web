"use client";
import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPersonalPrepClock } from "../../shared/personalPrep/personalPrepClock";
import { createLearnerPreviewModel } from "@/entities/learning/preview/learnerPreview.fixtures";
import {
  LEARNER_PERSONAS,
  LEARNER_ACCESS,
  LEARNER_OUTCOMES,
  LEARNER_ERRORS,
  LEARNER_IDENTITIES,
} from "@/entities/learning/preview/learnerPreview.constants";
import type {
  LearnerPersona,
  LearnerAccess,
  LearnerOutcome,
} from "@/entities/learning/preview/learnerPreview.types";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { applyRecallCommand } from "@/entities/learning/library/flashcard.preview";
import { LearnerPreviewContext } from "./LearnerPreviewContext";
export function LearnerPreviewProvider({ children }: { children: ReactNode }) {
  const [clock] = useState(createPersonalPrepClock);
  useSyncExternalStore(clock.subscribe, clock.snapshot, clock.serverSnapshot);
  const [model, setModel] = useState(createLearnerPreviewModel),
    [persona, setPersonaState] = useState<LearnerPersona>(LEARNER_PERSONAS.MAIN),
    [access, setAccessState] = useState<LearnerAccess>(LEARNER_ACCESS.AVAILABLE),
    [outcome, setOutcome] = useState<LearnerOutcome>(LEARNER_OUTCOMES.SUCCESS),
    [screen, setScreen] = useState<ScreenState>(SCREEN_STATES.READY),
    [generation, setGeneration] = useState(0);
  const epoch = useRef(generation);
  const current = useRef(model);
  const actor = useRef(persona);
  const currentAccess = useRef(access);
  const nextOutcome = useRef(outcome);
  // Commands update the in-memory snapshot before another event can observe it.
  function updateModel(next: typeof model) {
    current.current = next;
    setModel(next);
  }

  function invalidate() {
    epoch.current += 1;
    setGeneration(epoch.current);
  }
  return (
    <LearnerPreviewContext.Provider
      value={{
        getNow: clock.getNow,
        clockOverride: clock.getOverride(),
        getClockGeneration: clock.snapshot,
        setClock: (value) => {
          clock.set(value);
          invalidate();
        },
        getModel: () => current.current,
        getPersona: () => actor.current,
        getAccess: () => currentAccess.current,
        getGeneration: () => epoch.current,
        model,
        persona,
        access,
        outcome,
        screen,
        generation,
        setOutcome: (value) => {
          nextOutcome.current = value;
          setOutcome(value);
        },
        runReview: (command, expectedGeneration) => {
          if (expectedGeneration !== epoch.current) return { ok: false, error: LEARNER_ERRORS.CONFLICT };
          const result = applyRecallCommand(current.current, command, actor.current, nextOutcome.current, {
            ownerId: LEARNER_IDENTITIES[actor.current].id,
            now: clock.getNow(),
            available: currentAccess.current === LEARNER_ACCESS.AVAILABLE,
          });
          nextOutcome.current = LEARNER_OUTCOMES.SUCCESS;
          setOutcome(LEARNER_OUTCOMES.SUCCESS);
          if (result.result.ok) updateModel(result.model);
          return result.result;
        },
        setScreen,
        setPersona: (value) => {
          actor.current = value;
          setPersonaState(value);
          invalidate();
        },
        setAccess: (value) => {
          currentAccess.current = value;
          setAccessState(value);
          invalidate();
        },
        reset: () => {
          updateModel(createLearnerPreviewModel());
          currentAccess.current = LEARNER_ACCESS.AVAILABLE;
          nextOutcome.current = LEARNER_OUTCOMES.SUCCESS;
          setAccessState(LEARNER_ACCESS.AVAILABLE);
          setOutcome(LEARNER_OUTCOMES.SUCCESS);
          setScreen(SCREEN_STATES.READY);
          invalidate();
        },
      }}
    >
      {children}
    </LearnerPreviewContext.Provider>
  );
}
