import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";
import type { components } from "@/shared/api/generated/openapi";

/** A course as the backend stores it: the generated view plus its owner, which never crosses the wire. */
export type StoredCourse = components["schemas"]["CourseView"] & { ownerId: string };

const SEEDED_AT = "2026-01-01T00:00:00Z";

// Codes match the Studio fixtures, so the entry point shows on the same courses in mock mode.
export const PREVIEW_COURSES: readonly StoredCourse[] = [
  {
    id: "101",
    code: "chinese-for-beginners",
    name: "Chinese for beginners",
    description: "Greetings, numbers and everyday phrases.\nBuilt for a first month of study.",
    status: "DRAFT",
    version: 1,
    createdAt: SEEDED_AT,
    updatedAt: SEEDED_AT,
    ownerId: ACCOUNT_PREVIEW_USER_IDS.MEMBER,
  },
  {
    id: "102",
    code: "english-everyday-communication",
    name: "English for everyday communication",
    description: "Short dialogues for work and travel.",
    status: "ACTIVE",
    version: 3,
    createdAt: SEEDED_AT,
    updatedAt: SEEDED_AT,
    activatedAt: SEEDED_AT,
    ownerId: ACCOUNT_PREVIEW_USER_IDS.STAFF,
  },
];
