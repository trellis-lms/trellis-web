"use client";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type { PracticeModeWorkspace } from "@/features/learning/shared/practiceModes/PracticeModeContext";
import type { LearnerPreviewContextValue } from "@/features/learning/learner/shared/LearnerPreviewContext";
import type { StudyPackContextValue } from "@/features/learning/shared/studyPacks/StudyPackContext";
import type { PersonalPrepValue } from "@/features/learning/shared/personalPrep/PersonalPrepContext";
import { modeItems, practiceMilestonesFor } from "@/entities/learning/practiceModes/practiceMode.selectors";
import { PRACTICE_MODE_ERRORS as E } from "@/entities/learning/practiceModes/practiceMode.constants";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import { ATTEMPT_STATES } from "@/entities/learning/assessment/assessmentRuntime.constants";
import { assessmentRuntimeWorkspace } from "./useConnectedAssessmentWorkspace";
export function usePracticeModeWorkspace(
  store: InstructorPreviewStore,
  learner: LearnerPreviewContextValue,
  packs: StudyPackContextValue,
  prep: PersonalPrepValue,
  prepare: (model: InstructorModel) => InstructorModel,
): PracticeModeWorkspace {
  const actor = () => {
    const a = packs.actor(CONTENT_AREAS.LEARNING);
    return {
      ...a,
      now: learner.getNow(),
      personalization: learner.getModel().preferences[a.libraryOwnerId ?? a.userId]?.personalization ?? false,
    };
  };
  const generation = () => `${packs.generation(CONTENT_AREAS.LEARNING)}:${learner.getClockGeneration()}`;
  const input = () => ({ actor: actor(), learning: learner.getModel() }),
    model = prepare(store.model),
    a = actor();
  const runtime = assessmentRuntimeWorkspace(store, actor, generation, prepare);
  return {
    generation: generation(),
    available: a.available && !a.guest,
    now: learner.getNow,
    preferences: (a.available && model.practiceGamePreferences[a.userId]) || {
      revision: 0,
      enabled: false,
      xpEnabled: false,
    },
    sources: a.available ? prep.sourceChoices : [],
    count: (source, mode) => modeItems(prepare(store.getModel()), source, mode, input()).length,
    awards: !a.available ? [] : model.practiceMilestones.filter((r) => r.ownerId === a.userId),
    runs: runtime.deliveries.flatMap((delivery) => {
      const session = model.assessmentSessions.find((s) => s.id === delivery.id);
      return session?.practiceGame &&
        session.source.kind === "personalPractice" &&
        session.source.ownerId === a.userId
        ? [
            {
              id: session.id,
              title: session.settings.name,
              mode: session.practiceGame.mode,
              at: session.practiceGame.createdAt,
              attempts: delivery.history.map((h) => ({
                id: h.id,
                submitted: h.state === ATTEMPT_STATES.SUBMITTED,
                milestones: practiceMilestonesFor(model, h.id, input()),
              })),
            },
          ]
        : [];
    }),
    run: async (command, expected) => {
      const { applyPracticeMode } = await import("@/entities/learning/practiceModes/practiceMode.preview");
      if (expected !== generation()) return { ok: false, error: E.STALE };
      const result = applyPracticeMode(prepare(store.getModel()), command, input());
      if (result.outcome.ok) store.commit(result.model);
      return result.outcome;
    },
    runtime,
  };
}
