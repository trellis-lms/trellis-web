import type { Cohort } from "@/entities/adminWorkspace/adminWorkspace.types";
import type { InstructorPersona, InstructorModel, InstructorError } from "../model/instructor.types";
import type {
  TEACHING_ACTIONS,
  TEACHING_ERRORS,
  TEACHING_ASSIGNMENT_STATES,
  TEACHING_NOTIFICATION_STATES,
} from "./teachingGroups.constants";
export type TeachingError = (typeof TEACHING_ERRORS)[keyof typeof TEACHING_ERRORS];
export type TeachingCohort = Pick<Cohort, "id" | "name" | "scope" | "organizationId" | "instructorId"> & {
  organizationName: string;
  instructorName: string;
  revision: number;
  members: { id: string; name: string }[];
  grants: { persona: InstructorPersona; from: string; until: string; active: boolean }[];
};
export type AssignmentException = { memberId: string; dueLocal: string; reason: string };
export type CourseAssignment = {
  id: string;
  revision: number;
  cohortId: string;
  courseSlug: string;
  versionId: string;
  dueLocal: string;
  exceptions: AssignmentException[];
  reason: string;
  state: (typeof TEACHING_ASSIGNMENT_STATES)[keyof typeof TEACHING_ASSIGNMENT_STATES];
  notification: (typeof TEACHING_NOTIFICATION_STATES)[keyof typeof TEACHING_NOTIFICATION_STATES] | null;
  at: string;
};
export type AssignmentInput = Pick<
  CourseAssignment,
  "cohortId" | "courseSlug" | "versionId" | "dueLocal" | "exceptions" | "reason"
> & {
  expectedRevision: number;
  expectedMembershipRevision: number;
  assignmentId: string;
  creationKey: string;
};
export type TeachingCommand = {
  kind: (typeof TEACHING_ACTIONS)[keyof typeof TEACHING_ACTIONS];
  input: AssignmentInput;
  confirmed: boolean;
  notificationFailed: boolean;
};
export type TeachingResult =
  | { ok: true; model: InstructorModel; assignmentId: string }
  | { ok: false; error: InstructorError; existingId?: string };
