import type { Cohort } from "@/entities/adminWorkspace/adminWorkspace.types";
import type {
  InstructorPersona,
  InstructorModel,
  InstructorError,
  InstructorScope,
} from "../model/instructor.types";
import type {
  TEACHING_ACTIONS,
  TEACHING_ERRORS,
  TEACHING_ASSIGNMENT_STATES,
  TEACHING_NOTIFICATION_STATES,
  PERSONAL_CLASS_ACTIONS,
  CLASS_INVITATION_STATES,
} from "./teachingGroups.constants";
export type TeachingError = (typeof TEACHING_ERRORS)[keyof typeof TEACHING_ERRORS];
export type TeachingCohort = Pick<Cohort, "id" | "name" | "organizationId" | "instructorId"> & {
  scope: InstructorScope;
  personal?: {
    description: string;
    archived: boolean;
    courseSlug: string | null;
    formerMembers: { id: string; name: string; removedAt: string }[];
    invitations: ClassInvitation[];
  };
  organizationName: string;
  instructorName: string;
  revision: number;
  members: { id: string; name: string }[];
  grants: { persona: InstructorPersona; from: string; until: string; active: boolean }[];
};
export type ClassInvitation = {
  id: string;
  code: string;
  expiresAt: string;
  state: (typeof CLASS_INVITATION_STATES)[keyof typeof CLASS_INVITATION_STATES];
  acceptedBy: string | null;
};
export type PersonalClassCommand =
  | {
      kind: typeof PERSONAL_CLASS_ACTIONS.CREATE;
      name: string;
      description: string;
      courseSlug: string | null;
    }
  | ({ cohortId: string; expectedRevision: number } & (
      | {
          kind: typeof PERSONAL_CLASS_ACTIONS.EDIT;
          name: string;
          description: string;
          courseSlug: string | null;
        }
      | { kind: typeof PERSONAL_CLASS_ACTIONS.ARCHIVE }
      | { kind: typeof PERSONAL_CLASS_ACTIONS.INVITE }
      | { kind: typeof PERSONAL_CLASS_ACTIONS.REVOKE_INVITE; invitationId: string }
      | { kind: typeof PERSONAL_CLASS_ACTIONS.REMOVE_MEMBER; memberId: string }
    ));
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
