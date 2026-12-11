import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { LearnerPreviewModel } from "../preview/learnerPreview.types";
import type { PrepActor, PrepSource } from "../personalization/examPrep.types";
import type {
  PRACTICE_MODES,
  PRACTICE_MODE_ACTIONS as A,
  PRACTICE_MODE_ERRORS,
  PRACTICE_MILESTONES,
} from "./practiceMode.constants";
export type PracticeMode = (typeof PRACTICE_MODES)[keyof typeof PRACTICE_MODES];
export type PracticeModeRun = { mode: PracticeMode; signature: string; createdAt: string };
export type PracticeGamePreferences = { revision: number; enabled: boolean; xpEnabled: boolean };
export type PracticeMilestone = {
  id: string;
  ownerId: string;
  kind: (typeof PRACTICE_MILESTONES)[keyof typeof PRACTICE_MILESTONES];
  attemptId: string;
  at: string;
  xp: number;
};
export type PracticeModeInput = { actor: PrepActor; learning: LearnerPreviewModel };
export type PracticeModeCommand =
  | {
      kind: typeof A.START;
      requestId: string;
      source: PrepSource;
      mode: PracticeMode;
      count: number;
      minutes: number;
    }
  | { kind: typeof A.PREFERENCES; expectedRevision: number; enabled: boolean; xpEnabled: boolean }
  | { kind: typeof A.AWARD; attemptId: string; milestone: PracticeMilestone["kind"] };
export type PracticeModeOutcome =
  | { ok: true; sessionId?: string; duplicate?: boolean }
  | {
      ok: false;
      error: (typeof PRACTICE_MODE_ERRORS)[keyof typeof PRACTICE_MODE_ERRORS];
      available?: number;
    };
export type PracticeModeResult = { model: InstructorModel; outcome: PracticeModeOutcome };
