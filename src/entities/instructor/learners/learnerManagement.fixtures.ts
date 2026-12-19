import { INSTRUCTOR_NOW } from "../model/instructor.constants";
import type { InstructorActivity } from "./learnerManagement.types";
/** The first line of the teacher's activity log; real events replace it when the audit contract lands. */
export const INITIAL_ACTIVITY: InstructorActivity = {
  id: "activity-initial",
  action: "workspaceOpened",
  actor: "Noor Ali",
  target: "Teaching workspace",
  at: INSTRUCTOR_NOW,
  reason: "Sample teaching workspace",
  outcome: "success" as const,
};
