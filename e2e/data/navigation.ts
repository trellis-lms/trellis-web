/**
 * The administrator of the navigation smoke; the teacher and the learners are the release path's. From the
 * environment like them: the repository holds no credential of a shared stack.
 */
import type { Account } from "./release";

export const ADMINISTRATOR: Account = {
  email: process.env.E2E_ADMIN_EMAIL ?? "",
  password: process.env.E2E_ADMIN_PASSWORD ?? "",
};
