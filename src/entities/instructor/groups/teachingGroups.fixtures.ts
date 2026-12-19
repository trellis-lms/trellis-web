/** Read-only cohort snapshot shares Admin P2 IDs; scoped teaching contracts replace it at integration. */
import { INSTRUCTOR_SCOPES } from "../model/instructor.constants";
import type { TeachingCohort } from "./teachingGroups.types";
import type { SampleOwner } from "../model/instructor.types";

/** Two more learners so the first class reads like a real roster. */
const FOUNDATIONS_EXTRA_MEMBERS = [
  { id: "1012", name: "Priya Shah" },
  { id: "1013", name: "Omar Haddad" },
] as const;

/**
 * The signed-in sample teacher owns the sample classes: personal teaching shows the whole sample.
 */
export function createTeachingCohorts(owner: SampleOwner): TeachingCohort[] {
  return [
    {
      id: "cohort-foundations",
      name: "Foundations · Winter",
      scope: INSTRUCTOR_SCOPES.PERSONAL,
      instructorId: owner.id,
      instructorName: owner.name,
      revision: 1,
      members: [
        { id: "1002", name: "Minh Anh" },
        { id: "1004", name: "Jamie Park" },
        { id: "1005", name: "Sam Rivera" },
        ...FOUNDATIONS_EXTRA_MEMBERS,
      ],
      personal: {
        description: "Winter beginner group.",
        archived: false,
        formerMembers: [],
        invitations: [],
      },
    },
  ];
}
