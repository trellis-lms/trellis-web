/** Mock-only overview projection; O2/O3 replace this with generated GraphQL operation types. */
import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { OVERVIEW_NEW_USER_ID } from "./overview.constants";
import type { OverviewRelationship, Overview } from "./overview.types";

const FIXTURE_DATE = "2026-12-14T02:00:00+07:00";
export const EMPTY_OVERVIEW: Overview = {
  date: FIXTURE_DATE,
  learning: { courseCount: 0, classes: 0, due: 0, weeklyCompleted: 0, weeklyTarget: 0 },
  teaching: { draft: 0, published: 0, archived: 0, classes: 0, learners: 0, grading: 0 },
  agenda: [],
};
const DUAL_OVERVIEW: Overview = {
  date: FIXTURE_DATE,
  learning: {
    courseCount: 1,
    classes: 1,
    due: 1,
    weeklyCompleted: 3,
    weeklyTarget: 5,
    continueCourse: {
      title: "English for Everyday Communication",
      progress: 62,
      href: LEARNING_ROUTES.learnCourse("english-everyday-communication"),
    },
  },
  teaching: {
    draft: 1,
    published: 1,
    archived: 0,
    classes: 2,
    learners: 24,
    grading: 1,
    recentCourse: { title: "Chinese for Beginners", href: STUDIO_ROUTES.studio },
  },
  agenda: [
    {
      id: "a1",
      title: "Daily conversations",
      area: "learning",
      kind: "assignment",
      deadline: "2026-12-14T10:00:00+07:00",
      href: LEARNING_ROUTES.learn,
    },
    {
      id: "a2",
      title: "Chinese for Beginners",
      area: "teaching",
      kind: "grading",
      deadline: "2026-12-14T12:00:00+07:00",
      href: STUDIO_ROUTES.studioExamRounds,
    },
    {
      id: "a3",
      title: "Speaking practice",
      area: "teaching",
      kind: "session",
      deadline: "2026-12-14T18:00:00+07:00",
      href: STUDIO_ROUTES.studioExamRounds,
    },
    {
      id: "a4",
      title: "Chinese: Everyday Stories",
      area: "teaching",
      kind: "preflight",
      deadline: "2026-12-14T19:00:00+07:00",
      href: STUDIO_ROUTES.studio,
    },
  ],
};
const DUAL_RELATIONSHIPS: OverviewRelationship[] = [
  {
    id: "r1",
    title: "Chinese for Beginners",
    relationship: "owner",
    status: "published",
    lastActivity: FIXTURE_DATE,
    href: STUDIO_ROUTES.studio,
  },
  {
    id: "r2",
    title: "Chinese: Everyday Stories",
    relationship: "owner",
    status: "draft",
    lastActivity: FIXTURE_DATE,
    href: STUDIO_ROUTES.studio,
  },
  {
    id: "r3",
    title: "English for Everyday Communication",
    relationship: "learner",
    status: "active",
    lastActivity: FIXTURE_DATE,
    href: LEARNING_ROUTES.learnCourse("english-everyday-communication"),
  },
];
export function overviewFixture(userId: string): {
  overview: Overview;
  relationships: OverviewRelationship[];
} {
  if (
    userId === OVERVIEW_NEW_USER_ID ||
    ![
      ACCOUNT_PREVIEW_USER_IDS.MEMBER,
      ACCOUNT_PREVIEW_USER_IDS.SECOND_MEMBER,
      ACCOUNT_PREVIEW_USER_IDS.ADMIN,
    ].some((id) => id === userId)
  )
    return { overview: EMPTY_OVERVIEW, relationships: [] };
  return { overview: DUAL_OVERVIEW, relationships: DUAL_RELATIONSHIPS };
}
