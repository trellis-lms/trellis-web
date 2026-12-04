import type { LearnerPreferences } from "../preview/learnerPreview.types";
import type {
  PLAN_ACTIONS,
  EVIDENCE_STATES,
  STUDY_DAYS,
  PERSONALIZATION_MODES,
  RECOMMENDATION_REASONS,
} from "./personalization.constants";
export type PersonalizationMode = (typeof PERSONALIZATION_MODES)[keyof typeof PERSONALIZATION_MODES];
export type StudyDay = (typeof STUDY_DAYS)[number];
export type StudySession = {
  id: string;
  ownerId: string;
  courseSlug: string;
  lessonId: string;
  day: StudyDay;
  minutes: number;
};
export type SkillEvidence = {
  id: string;
  ownerId: string;
  courseSlug: string;
  lessonId: string;
  name: string;
  objective: string;
  state: (typeof EVIDENCE_STATES)[keyof typeof EVIDENCE_STATES];
  range: [number, number] | null;
  count: number;
  updatedAt: string;
  evidence: string[];
};
export type LessonRecommendation = {
  courseSlug: string;
  lessonId: string;
  title: string;
  minutes: number;
  reason: (typeof RECOMMENDATION_REASONS)[keyof typeof RECOMMENDATION_REASONS];
  fallback: Exclude<PersonalizationMode, "available"> | "consentOff" | null;
};
export type PlanCommand =
  | { kind: typeof PLAN_ACTIONS.PREFERENCES; value: Omit<LearnerPreferences, "revision">; revision: number }
  | { kind: typeof PLAN_ACTIONS.ADD; courseSlug: string; lessonId: string; day: StudyDay; minutes: number }
  | { kind: typeof PLAN_ACTIONS.REMOVE; id: string };
