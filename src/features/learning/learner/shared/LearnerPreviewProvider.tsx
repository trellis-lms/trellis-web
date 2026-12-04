"use client";
import { useRef, useState, type ReactNode } from "react";
import { createLearnerPreviewModel } from "@/entities/learning/learnerPreview.fixtures";
import {
  LEARNER_PERSONAS,
  LEARNER_ACCESS,
  LEARNER_OUTCOMES,
} from "@/entities/learning/learnerPreview.constants";
import { learnerCanOpenLesson } from "@/entities/learning/learnerPreview.selectors";
import type { LearnerPersona, LearnerAccess, LearnerOutcome } from "@/entities/learning/learnerPreview.types";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { LearnerPreviewContext } from "./LearnerPreviewContext";
export function LearnerPreviewProvider({ children }: { children: ReactNode }) {
  const [model, setModel] = useState(createLearnerPreviewModel),
    [persona, setPersonaState] = useState<LearnerPersona>(LEARNER_PERSONAS.MAIN),
    [access, setAccessState] = useState<LearnerAccess>(LEARNER_ACCESS.AVAILABLE),
    [outcome, setOutcome] = useState<LearnerOutcome>(LEARNER_OUTCOMES.SUCCESS),
    [screen, setScreen] = useState<ScreenState>(SCREEN_STATES.READY),
    [generation, setGeneration] = useState(0),
    [selectedLessons, setSelectedLessons] = useState<Record<string, string>>({});
  const epoch = useRef(generation);
  function invalidate() {
    epoch.current += 1;
    setGeneration(epoch.current);
    setSelectedLessons({});
  }
  return (
    <LearnerPreviewContext.Provider
      value={{
        model,
        persona,
        access,
        outcome,
        screen,
        generation,
        selectedLessons,
        setOutcome,
        setScreen,
        setPersona: (value) => {
          setPersonaState(value);
          invalidate();
        },
        setAccess: (value) => {
          setAccessState(value);
          invalidate();
        },
        reset: () => {
          setModel(createLearnerPreviewModel());
          setAccessState(LEARNER_ACCESS.AVAILABLE);
          setOutcome(LEARNER_OUTCOMES.SUCCESS);
          setScreen(SCREEN_STATES.READY);
          invalidate();
        },
        selectLesson: (slug, id) => {
          const course = model.courses.find(
            (item) => item.slug === slug && learnerCanOpenLesson(persona, access, item, id),
          );
          if (course) setSelectedLessons((previous) => ({ ...previous, [slug]: id }));
        },
      }}
    >
      {children}
    </LearnerPreviewContext.Provider>
  );
}
