/** Read-only cohort snapshot shares Admin P2 IDs; scoped teaching contracts replace it at integration. */
import {
  INSTRUCTOR_PERSONAS,
  INSTRUCTOR_SCOPES,
  INSTRUCTOR_COURSE_IDS,
  INSTRUCTOR_NOW,
} from "../model/instructor.constants";
import {
  TEACHING_ASSIGNMENT_STATES,
  TEACHING_NOTIFICATION_STATES,
  TEACHING_DEFAULT_DUE,
} from "./teachingGroups.constants";
import type { TeachingCohort, CourseAssignment } from "./teachingGroups.types";
export function createTeachingCohorts(): TeachingCohort[] {
  return [
    {
      id: "cohort-foundations",
      name: "Foundations · Winter",
      scope: INSTRUCTOR_SCOPES.ACADEMY,
      organizationId: "org-academy",
      organizationName: "Academy",
      instructorId: "1006",
      instructorName: "Noor Ali",
      revision: 1,
      members: [
        { id: "1002", name: "Minh Anh" },
        { id: "1004", name: "Jamie Park" },
        { id: "1005", name: "Sam Rivera" },
      ],
      grants: [
        {
          persona: INSTRUCTOR_PERSONAS.INSTRUCTOR,
          from: "2026-11-01T00:00:00Z",
          until: "2027-02-01T00:00:00Z",
          active: true,
        },
        {
          persona: INSTRUCTOR_PERSONAS.READER,
          from: "2026-11-01T00:00:00Z",
          until: "2027-02-01T00:00:00Z",
          active: true,
        },
      ],
    },
    {
      id: "cohort-lab",
      name: "Research Circle",
      scope: INSTRUCTOR_SCOPES.RESEARCH,
      organizationId: "org-lab",
      organizationName: "Learning Lab",
      instructorId: "1003",
      instructorName: "Lin Wei",
      revision: 1,
      members: [{ id: "1007", name: "Taylor Reed" }],
      grants: [
        {
          persona: INSTRUCTOR_PERSONAS.UNRELATED,
          from: "2026-11-01T00:00:00Z",
          until: "2027-02-01T00:00:00Z",
          active: true,
        },
      ],
    },
    {
      id: "cohort-previous",
      name: "Previous teaching group",
      scope: INSTRUCTOR_SCOPES.ACADEMY,
      organizationId: "org-academy",
      organizationName: "Academy",
      instructorId: "1006",
      instructorName: "Noor Ali",
      revision: 1,
      members: [],
      grants: [
        {
          persona: INSTRUCTOR_PERSONAS.INSTRUCTOR,
          from: "2026-01-01T00:00:00Z",
          until: "2026-02-01T00:00:00Z",
          active: false,
        },
      ],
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
