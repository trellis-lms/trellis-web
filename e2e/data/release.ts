/**
 * Settings of the release path specs. Everything comes from the environment: the repository holds no
 * credential and no address of a shared stack. How to run them is written with the release acceptance baseline
 * under `docs/tasks/`.
 */
const list = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

export type Account = { email: string; password: string };

const teacherEmail = process.env.E2E_TEACHER_EMAIL ?? "";
const teacherPassword = process.env.E2E_TEACHER_PASSWORD ?? "";
const learnerPassword = process.env.E2E_LEARNER_PASSWORD ?? "";

/** Card figures of a class appear from three students on, so the path needs three accounts. */
export const MINIMUM_LEARNERS = 3;

export const TEACHER: Account = { email: teacherEmail, password: teacherPassword };
export const LEARNERS: Account[] = list(process.env.E2E_LEARNER_EMAILS).map((email) => ({
  email,
  password: learnerPassword,
}));

export const RELEASE_CONFIGURED = Boolean(
  teacherEmail && teacherPassword && learnerPassword && LEARNERS.length >= MINIMUM_LEARNERS,
);

/** Where screenshots go; unset, they stay with the test's own output. */
export const EVIDENCE_DIR = process.env.E2E_EVIDENCE_DIR;

/**
 * Accounts the backend's setup job has just created, with the temporary password it was given. A first
 * sign-in happens once, so every run needs new addresses; unset, the temporary-password path is skipped.
 */
export const FIRST_ACCOUNTS = {
  password: process.env.E2E_FIRST_PASSWORD ?? "",
  administrator: process.env.E2E_FIRST_ADMIN_EMAIL ?? "",
  teacher: process.env.E2E_FIRST_TEACHER_EMAIL ?? "",
  student: process.env.E2E_FIRST_STUDENT_EMAIL ?? "",
};

/**
 * A mail catcher of the run's own: `host` and `port` as the backend reaches its SMTP side, `api` as this
 * process reads what arrived. Unset, the mail path is skipped.
 */
export const MAIL_CATCHER = {
  host: process.env.E2E_MAIL_HOST ?? "",
  port: process.env.E2E_MAIL_PORT ?? "2525",
  api: process.env.E2E_MAIL_API_URL ?? "",
};
