import type { Cohort } from "@/entities/adminWorkspace/adminWorkspace.types";
import type { InstructorScope } from "../model/instructor.types";
import type { PERSONAL_CLASS_ACTIONS, CLASS_INVITATION_STATES } from "./teachingGroups.constants";
export type TeachingCohort = Pick<Cohort, "id" | "name" | "instructorId"> & {
  scope: InstructorScope;
  personal: {
    description: string;
    archived: boolean;
    formerMembers: { id: string; name: string; removedAt: string }[];
    invitations: ClassInvitation[];
  };
  instructorName: string;
  revision: number;
  members: { id: string; name: string }[];
};
export type ClassInvitation = {
  id: string;
  code: string;
  expiresAt: string;
  state: (typeof CLASS_INVITATION_STATES)[keyof typeof CLASS_INVITATION_STATES];
  acceptedBy: string | null;
  /** When the code was used; seeded joins have none. */
  acceptedAt?: string;
};
export type PersonalClassCommand =
  | {
      kind: typeof PERSONAL_CLASS_ACTIONS.CREATE;
      name: string;
      description: string;
    }
  | ({ cohortId: string; expectedRevision: number } & (
      | {
          kind: typeof PERSONAL_CLASS_ACTIONS.EDIT;
          name: string;
          description: string;
        }
      | { kind: typeof PERSONAL_CLASS_ACTIONS.ARCHIVE }
      | { kind: typeof PERSONAL_CLASS_ACTIONS.INVITE }
      | { kind: typeof PERSONAL_CLASS_ACTIONS.REVOKE_INVITE; invitationId: string }
      | { kind: typeof PERSONAL_CLASS_ACTIONS.REMOVE_MEMBER; memberId: string }
    ));
