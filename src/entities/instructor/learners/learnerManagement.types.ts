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
  invitationAttempts: number;
  reason: string;
};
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
export type LearnerInput = {
  name: string;
  email: string;
  courseSlug: string;
  cohortId: string;
  versionId: string;
};
export type LearnerCommand = {
  kind: LearnerAction;
  target: string;
  expectedRevision: number;
  input?: LearnerInput;
  reason: string;
  confirmed: boolean;
};
