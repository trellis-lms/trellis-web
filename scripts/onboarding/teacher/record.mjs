/**
 * Walks the class and exam chain on a release build of the web app against a freshly set up backend, and
 * writes the teacher film's picture list; the student does their part unfilmed. See `../build.sh`.
 */
import { rmSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createFilm, SCALE, VIEWPORT } from "./capture.mjs";

const WEB = process.env.ONBOARDING_WEB_URL;
const OUT = process.env.ONBOARDING_CAPTURE_DIR;
if (!WEB || !OUT) throw new Error("ONBOARDING_WEB_URL and ONBOARDING_CAPTURE_DIR are required.");

/** Sample accounts of the backend's `dev` profile; see `prepare.sql`. */
const PASSWORD = "student-dev";
const TEACHER = "emma@example.test";
const STUDENT = "lucas@example.test";

const CLASS_NAME = "English A2: Tuesdays";
const EXAM_TITLE = "Daily routines quiz";
const EXAM_TEXT = `Question 1. She ___ to school every day.
A. go   *B. goes   C. going
Question 2. Which word means "very big"?
*A. huge   B. tiny   C. quiet
Question 3. Write the past tense of "eat".
Answer: ate
Question 4 [3]. Write two sentences about your weekend.
Essay
`;
const ESSAY = "On Saturday I played football. On Sunday I cooked with my family.";
rmSync(OUT, { recursive: true, force: true });
const browser = await chromium.launch();

async function signIn(email) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: SCALE,
    locale: "en-GB",
    timezoneId: "Europe/London",
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(`${WEB}/en/login`, { waitUntil: "networkidle" });
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(PASSWORD);
  await page.locator("form button[type=submit]").click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"));
  // The introductions themselves must not cover what is being filmed.
  for (const role of ["TEACHER", "STUDENT"]) {
    for (const key of ["welcome", "start", "tour", "review"]) {
      const status = await send(page, "PUT", `/api/me/guides/${role}/${key}`, { enabled: false });
      if (status >= 500) throw new Error(`Could not turn a guide off: ${status}`);
    }
  }
  return page;
}

function send(page, method, path, body) {
  return page.evaluate(
    async ([m, p, b]) =>
      (
        await fetch(p, {
          method: m,
          headers: { "content-type": "application/json", "idempotency-key": crypto.randomUUID() },
          body: JSON.stringify(b),
        })
      ).status,
    [method, path, body],
  );
}

const go = (page, path) => page.goto(`${WEB}/en${path}`, { waitUntil: "networkidle" });
const button = (scope, name) => scope.getByRole("button", { name }).first();

const teacher = await signIn(TEACHER);
const student = await signIn(STUDENT);
const teaching = createFilm("teacher", OUT);

// Teacher: a class and its invite code.
await go(teacher, "/studio/cohorts");
await teaching.click(teacher, "class", button(teacher, "Create new class"));
const dialog = teacher.getByRole("dialog");
await teaching.type(teacher, "className", dialog.getByRole("textbox", { name: "Class name" }), CLASS_NAME, 5);
await teaching.click(teacher, "classSave", button(dialog, "Create new class"));
await teacher.getByRole("link", { name: /Tuesdays/ }).click();
await teaching.click(teacher, "invite", button(teacher, "Create invite code"));
const codeText = teacher.getByText(/^[A-Z0-9]{3}-[A-Z0-9]{3}$/);
await codeText.waitFor();
await teacher
  .getByRole("button", { name: "Dismiss" })
  .click()
  .catch(() => {});
await teaching.show(teacher, "inviteShare", codeText);
const code = (await codeText.innerText()).trim();

// Student: join with the code.
await go(student, "/learn/classes");
await student.getByRole("textbox", { name: "Invite code" }).fill(code);
await button(student, "Join class").click();
await student
  .getByRole("link", { name: /Tuesdays/ })
  .first()
  .waitFor();

// Teacher: write the exam and assign it.
await go(teacher, "/studio/assessments/new/text");
await teaching.type(
  teacher,
  "examTitle",
  teacher.getByRole("textbox", { name: "Exam title" }),
  EXAM_TITLE,
  4,
);
await teaching.type(teacher, "examText", teacher.getByRole("textbox", { name: "Exam text" }), EXAM_TEXT, 14);
await teaching.click(teacher, "examContinue", button(teacher, "Continue"));
await teaching.click(teacher, "examSave", button(teacher, "Save exam"));
await teaching.click(teacher, "assign", teacher.getByRole("link", { name: "Assign an exam" }));
await teaching.click(teacher, "assignClass", teacher.getByRole("checkbox", { name: CLASS_NAME }));
await teaching.click(teacher, "assignNow", button(teacher, "Assign now"));
await teacher.waitForURL(/assessment-sessions\/\d+/);
const roundPath = new URL(teacher.url()).pathname.replace(/^\/en/, "");

// Student: take it and hand it in.
await go(student, "/learn/assignments");
await student.getByRole("link", { name: new RegExp(EXAM_TITLE) }).click();
await button(student, "Start").click();
await student.waitForURL(/\/take/);
await student.getByRole("radio", { name: "B. goes" }).check();
await student.getByRole("radio", { name: "A. huge" }).check();
const answers = student.getByRole("textbox", { name: "Your answer" });
await answers.first().fill("ate");
await answers.nth(1).fill(ESSAY);
await button(student, "Hand in").click();
await button(student.getByRole("alertdialog"), "Hand in").click();
await student.waitForURL(/handed-in/);

// Teacher: mark the essay and release.
await go(teacher, roundPath);
await teaching.show(teacher, "handIns", teacher.getByText("Without the part to mark"));
await import("./grade.mjs").then((module) => module.grade({ teacher, teaching, button, go, roundPath }));

console.log(`teacher ${teaching.save()} steps`);
await browser.close();
