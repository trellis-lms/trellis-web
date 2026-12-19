import type { SessionAction } from "../sessions/assessmentSession.types";
import type {
  LEARNER_STATES,
  LEARNER_ACTIONS,
  MANAGEMENT_ERRORS,
  ACTIVITY_KINDS,
} from "./learnerManagement.constants";
export type LearnerState = (typeof LEARNER_STATES)[keyof typeof LEARNER_STATES];
export type LearnerAction = (typeof LEARNER_ACTIONS)[keyof typeof LEARNER_ACTIONS];
export type ManagementError = (typeof MANAGEMENT_ERRORS)[keyof typeof MANAGEMENT_ERRORS];
export type ManagedLearner = {
  id: string;
  learnerUserId: string;
  name: string;
  email: string;
  courseSlug: string;
  cohortId: string;
  versionId: string;
  state: LearnerState;
  revision: number;
  progress: number;
  joinedAt: string | null;
  lastActiveAt: string | null;
  reason: string;
};
/** One student of the teacher, however many classes they sit in. Derived, never stored. */
export type ClassStudent = {
  id: string;
  name: string;
  email: string;
  classes: { id: string; name: string }[];
  state: LearnerState;
  progress: number;
  reason: string;
};
/** The only per-student state the store keeps; everything else comes from class membership. */
export type SuspendedLearner = { id: string; reason: string };
export type InstructorActivity = {
  resourceId?: string;
  id: string;
  courseSlug?: string;
  action:
    (typeof ACTIVITY_KINDS)[keyof typeof ACTIVITY_KINDS] | LearnerAction | SessionAction | "workspaceOpened";
  actor: string;
  target: string;
  at: string;
  reason: string;
  outcome: "success" | "failed" | "denied";
};
export type LearnerCommand = {
  kind: LearnerAction;
  target: string;
  reason: string;
  confirmed: boolean;
};
