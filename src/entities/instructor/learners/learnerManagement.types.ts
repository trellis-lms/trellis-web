import type { SessionAction } from "../sessions/assessmentSession.types";
import type { ACTIVITY_KINDS } from "./learnerManagement.constants";
/** One student of the teacher, however many classes they sit in. Derived, never stored. */
export type ClassStudent = {
  id: string;
  name: string;
  email: string;
  classes: { id: string; name: string }[];
};
export type InstructorActivity = {
  resourceId?: string;
  id: string;
  action: (typeof ACTIVITY_KINDS)[keyof typeof ACTIVITY_KINDS] | SessionAction | "workspaceOpened";
  actor: string;
  target: string;
  at: string;
  reason: string;
  outcome: "success" | "failed" | "denied";
};
