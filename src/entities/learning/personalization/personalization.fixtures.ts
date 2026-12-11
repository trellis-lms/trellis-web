import type { SkillEvidence } from "./personalization.types";
import { EVIDENCE_STATES as S, LEARNING_GOALS as G } from "./personalization.constants";
import { LEARNER_COURSE_SLUGS as C, LEARNER_IDENTITIES as I } from "../preview/learnerPreview.constants";
export const GOAL_LESSON_ORDER: Record<(typeof G)[keyof typeof G], readonly string[]> = {
  [G.BALANCED]: [],
  [G.CONVERSATION]: ["greetings", "numbers-dates", "meeting-summary"],
  [G.READING]: ["tools-resources", "numbers-dates"],
};
/** Learner-only evidence samples; no inferred grades or Instructor answer-key imports. */
export function createSkillEvidence(): SkillEvidence[] {
  return [
    {
      id: "skill-greeting",
      ownerId: I.learner.id,
      courseSlug: C.CHINESE,
      lessonId: "greetings",
      name: "Polite greetings",
      objective: "Choose a respectful greeting for a new acquaintance.",
      state: S.ESTIMATE,
      range: [55, 75],
      count: 4,
      updatedAt: "2026-12-03T04:00:00Z",
      evidence: [
        "Recognized 您好 in two practice examples.",
        "Recalled a greeting in a self-review session.",
      ],
    },
    {
      id: "skill-habits",
      ownerId: I.learner.id,
      courseSlug: C.CHINESE,
      lessonId: "numbers-dates",
      name: "Describing a habit",
      objective: "Use 通常 in a short sentence about your weekend.",
      state: S.INSUFFICIENT,
      range: null,
      count: 0,
      updatedAt: "2026-12-04T02:00:00Z",
      evidence: [],
    },
    {
      id: "skill-resources",
      ownerId: I.learner.id,
      courseSlug: C.ENGLISH,
      lessonId: "tools-resources",
      name: "Finding examples",
      objective: "Choose a dictionary with example sentences.",
      state: S.STALE,
      range: [40, 65],
      count: 2,
      updatedAt: "2026-10-01T02:00:00Z",
      evidence: ["Selected a reference with examples in an older practice sample."],
    },
    {
      id: "skill-meeting",
      ownerId: I.otherLearner.id,
      courseSlug: C.RESEARCH,
      lessonId: "meeting-summary",
      name: "Meeting summaries",
      objective: "Summarize the next action in a short meeting.",
      state: S.INSUFFICIENT,
      range: null,
      count: 0,
      updatedAt: "2026-12-04T02:00:00Z",
      evidence: [],
    },
  ];
}
