/** Session-local roster; replace with authorized course-admission and invitation contracts. */
import { LEARNER_STATES } from "./learnerManagement.constants";
import { INSTRUCTOR_NOW } from "../model/instructor.constants";
import type { InstructorModel } from "../model/instructor.types";
import type { ManagedLearner, InstructorActivity } from "./learnerManagement.types";
export function createManagedLearners(
  model: Pick<InstructorModel, "courses" | "teachingCohorts">,
): ManagedLearner[] {
  const rows: ManagedLearner[] = [];
  for (const cohort of model.teachingCohorts) {
    const course = model.courses.find((item) => item.scope === cohort.scope);
    if (!course) continue;
    for (const [index, member] of cohort.members.entries())
      rows.push({
        id: `learner-${cohort.id}-${member.id}`,
        learnerUserId: member.id,
        name: member.name,
        email: `learner${member.id}@example.test`,
        courseSlug: course.course.slug,
        cohortId: cohort.id,
        versionId: `${course.course.slug}:v1`,
        state: LEARNER_STATES.ACTIVE,
        revision: 1,
        progress: [65, 35, 80][index % 3] ?? 0,
        joinedAt: "2026-11-10T02:00:00Z",
        lastActiveAt: "2026-12-02T05:00:00Z",
        invitationAttempts: 0,
        reason: "Initial teaching group",
      });
  }
  const course = model.courses[0],
    cohort = model.teachingCohorts.find((item) => item.scope === course?.scope);
  if (course && cohort) {
    rows.push({
      id: "learner-request-1",
      learnerUserId: "1010",
      name: "Avery Chen",
      email: "avery@example.test",
      courseSlug: course.course.slug,
      cohortId: cohort.id,
      versionId: `${course.course.slug}:v1`,
      state: LEARNER_STATES.PENDING,
      revision: 1,
      progress: 0,
      joinedAt: null,
      lastActiveAt: null,
      invitationAttempts: 0,
      reason: "I would like to join the beginner study group.",
    });
    rows.push({
      id: "learner-invite-1",
      learnerUserId: "1011",
      name: "Morgan Lee",
      email: "morgan@example.test",
      courseSlug: course.course.slug,
      cohortId: cohort.id,
      versionId: `${course.course.slug}:v1`,
      state: LEARNER_STATES.INVITED,
      revision: 1,
      progress: 0,
      joinedAt: null,
      lastActiveAt: null,
      invitationAttempts: 1,
      reason: "Study group invitation",
    });
  }
  return rows;
}
export const INITIAL_ACTIVITY: InstructorActivity = {
  id: "activity-initial",
  courseSlug: "chinese-for-beginners",
  action: "workspaceOpened",
  actor: "Noor Ali",
  target: "Chinese for Beginners",
  at: INSTRUCTOR_NOW,
  reason: "Sample teaching workspace",
  outcome: "success" as const,
};
