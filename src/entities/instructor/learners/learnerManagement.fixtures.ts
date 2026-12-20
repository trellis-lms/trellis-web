import { INSTRUCTOR_NOW } from "../model/instructor.constants";
import { EXAMPLE_TEACHER } from "@/entities/learning/assessment/runtimeActor";
import type { InstructorActivity } from "./learnerManagement.types";
/** The first line of the teacher's activity log; real events replace it when the audit contract lands. */
export const INITIAL_ACTIVITY: InstructorActivity = {
  id: "activity-initial",
  action: "workspaceOpened",
  actor: EXAMPLE_TEACHER.name,
  target: "Teaching workspace",
  at: INSTRUCTOR_NOW,
  reason: "Sample teaching workspace",
  outcome: "success" as const,
};
