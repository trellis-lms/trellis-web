"use client";
import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPersonalPrepClock } from "../../shared/personalPrep/personalPrepClock";
import { createLearnerPreviewModel } from "@/entities/learning/preview/learnerPreview.fixtures";
import {
  LEARNER_PERSONAS,
  LEARNER_ACCESS,
  LEARNER_OUTCOMES,
  LEARNER_ERRORS,
  LEARNER_SOURCE_STATES,
  LEARNER_IDENTITIES,
} from "@/entities/learning/preview/learnerPreview.constants";
import { learnerCanOpenLesson } from "@/entities/learning/preview/learnerPreview.selectors";
import type {
  LearnerPersona,
  LearnerAccess,
  LearnerOutcome,
} from "@/entities/learning/preview/learnerPreview.types";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { applyRecallCommand } from "@/entities/learning/library/flashcard.preview";
import { applyLibraryCommand } from "@/entities/learning/library/practiceLibrary.preview";
import { LearnerPreviewContext } from "./LearnerPreviewContext";
import { applyLearnerWorkflow } from "@/entities/learning/preview/learnerWorkflow.preview";
import { PERSONALIZATION_MODES } from "@/entities/learning/personalization/personalization.constants";
import { TUTOR_MODES } from "@/entities/learning/tutor/tutor.constants";
import { PRONUNCIATION_MODES } from "@/entities/learning/pronunciation/pronunciation.constants";
import type { PersonalizationMode } from "@/entities/learning/personalization/personalization.types";
import type { TutorMode } from "@/entities/learning/tutor/tutor.types";
import type { PronunciationMode } from "@/entities/learning/pronunciation/pronunciation.types";
export function LearnerPreviewProvider({ children }: { children: ReactNode }) {
  const [clock] = useState(createPersonalPrepClock);
  useSyncExternalStore(clock.subscribe, clock.snapshot, clock.serverSnapshot);
  const [personalizationMode, setPersonalizationMode] = useState<PersonalizationMode>(
    PERSONALIZATION_MODES.AVAILABLE,
  );
  const [tutorMode, setTutorMode] = useState<TutorMode>(TUTOR_MODES.AVAILABLE);
  const [pronunciationMode, setPronunciationMode] = useState<PronunciationMode>(
    PRONUNCIATION_MODES.AVAILABLE,
  );
  const [model, setModel] = useState(createLearnerPreviewModel),
    [persona, setPersonaState] = useState<LearnerPersona>(LEARNER_PERSONAS.MAIN),
    [access, setAccessState] = useState<LearnerAccess>(LEARNER_ACCESS.AVAILABLE),
    [outcome, setOutcome] = useState<LearnerOutcome>(LEARNER_OUTCOMES.SUCCESS),
    [screen, setScreen] = useState<ScreenState>(SCREEN_STATES.READY),
    [generation, setGeneration] = useState(0),
    [selectedLessons, setSelectedLessons] = useState<Record<string, string>>({});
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
    setSelectedLessons({});
  }
  return (
    <LearnerPreviewContext.Provider
      value={{
        commitPersonal: (next, revision, expected) => {
          if (revision !== current.current.revision || expected !== epoch.current) return false;
          updateModel(next);
          return true;
        },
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
        selectedLessons,
        personalizationMode,
        setPersonalizationMode,
        tutorMode,
        setTutorMode,
        pronunciationMode,
        setPronunciationMode,
        runWorkflow: (command, expectedGeneration) => {
          if (expectedGeneration !== epoch.current) return { ok: false, error: LEARNER_ERRORS.CONFLICT };
          const result = applyLearnerWorkflow(current.current, command, {
            persona: actor.current,
            access: currentAccess.current,
            outcome: nextOutcome.current,
            now: clock.getNow(),
          });
          nextOutcome.current = LEARNER_OUTCOMES.SUCCESS;
          setOutcome(LEARNER_OUTCOMES.SUCCESS);
          if (result.result.ok) updateModel(result.model);
          return result.result;
        },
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
        runLibrary: (command, expectedGeneration) => {
          if (expectedGeneration !== epoch.current) return { ok: false, error: LEARNER_ERRORS.CONFLICT };
          const result = applyLibraryCommand(
            current.current,
            command,
            actor.current,
            currentAccess.current,
            nextOutcome.current,
          );
          nextOutcome.current = LEARNER_OUTCOMES.SUCCESS;
          setOutcome(LEARNER_OUTCOMES.SUCCESS);
          if (result.result.ok) updateModel(result.model);
          return result.result;
        },
        setSourcesAvailable: (available) => {
          const owned = current.current.courses.filter(
            (item) => item.learnerId === LEARNER_IDENTITIES[actor.current].id,
          );
          updateModel({
            ...current.current,
            sources: current.current.sources.map((item) =>
              owned.some((course) => course.slug === item.courseSlug)
                ? {
                    ...item,
                    state: available ? LEARNER_SOURCE_STATES.AVAILABLE : LEARNER_SOURCE_STATES.REVOKED,
                  }
                : item,
            ),
          });
          invalidate();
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
          setPersonalizationMode(PERSONALIZATION_MODES.AVAILABLE);
          setTutorMode(TUTOR_MODES.AVAILABLE);
          setPronunciationMode(PRONUNCIATION_MODES.AVAILABLE);
          updateModel(createLearnerPreviewModel());
          currentAccess.current = LEARNER_ACCESS.AVAILABLE;
          nextOutcome.current = LEARNER_OUTCOMES.SUCCESS;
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
