/** Read-only cohort snapshot shares Admin P2 IDs; scoped teaching contracts replace it at integration. */
import { INSTRUCTOR_SCOPES, INSTRUCTOR_COURSE_IDS, INSTRUCTOR_NOW } from "../model/instructor.constants";
import {
  TEACHING_ASSIGNMENT_STATES,
  TEACHING_NOTIFICATION_STATES,
  TEACHING_DEFAULT_DUE,
} from "./teachingGroups.constants";
import type { TeachingCohort, CourseAssignment } from "./teachingGroups.types";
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
        description: "Winter beginner group for the Chinese course.",
        archived: false,
        courseSlug: INSTRUCTOR_COURSE_IDS.CHINESE,
        formerMembers: [],
        invitations: [],
      },
    },
  ];
}
export function createCourseAssignments(): CourseAssignment[] {
  return [
    {
      id: "course-assignment-1",
      revision: 1,
      cohortId: "cohort-foundations",
      courseSlug: INSTRUCTOR_COURSE_IDS.CHINESE,
      versionId: `${INSTRUCTOR_COURSE_IDS.CHINESE}:v1`,
      dueLocal: TEACHING_DEFAULT_DUE,
      exceptions: [],
      reason: "Winter teaching schedule",
      state: TEACHING_ASSIGNMENT_STATES.ASSIGNED,
      notification: TEACHING_NOTIFICATION_STATES.PENDING,
      at: INSTRUCTOR_NOW,
    },
  ];
}
