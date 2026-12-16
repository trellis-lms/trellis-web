import { SEED_USERS } from "../../src/mocks/auth.seed";
import { REAL_BACKEND } from "./real-backend";

/** Test users, named by role. Credentials come from the mock seed (test values only). */
export const USER_KEYS = { MEMBER: "member", ADMIN: "admin" } as const;
export type UserKey = (typeof USER_KEYS)[keyof typeof USER_KEYS];

export type TestUser = { email: string; password: string };

const byId = (id: string) => {
  const user = SEED_USERS.find((candidate) => candidate.id === id);
  if (!user) throw new Error(`Seed user ${id} missing`);
  return { email: user.email, password: user.password };
};

/**
 * Dev seed users of the backend (`db/changelog/data/dev` there): committed test values for the
 * isolated local stack only. A member without the staff grants, and a second account.
 */
const REAL_USERS: Record<UserKey, TestUser> = {
  member: { email: "reader@example.test", password: "reader-dev" },
  admin: { email: "staff@example.test", password: "staff-dev" },
};

export const TEST_USERS: Record<UserKey, TestUser> = REAL_BACKEND
  ? REAL_USERS
  : { member: byId("u-member"), admin: byId("u-admin") };

/**
 * The backend's dev-seed administrator (`platform-admin`: `user:read`, `user:manage` and
 * `platform.role-grants:manage`) for the user-directory specs. Only meaningful against the
 * isolated real backend; the mock backend's own admin is `TEST_USERS.admin`.
 */
export const PLATFORM_ADMIN_USER: TestUser = { email: "admin@example.test", password: "admin-dev" };
