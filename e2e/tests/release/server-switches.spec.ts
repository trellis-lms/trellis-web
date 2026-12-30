import type { Page } from "@playwright/test";
import { EXAM_LINK_ROUTES } from "../../../src/shared/constants/routes/examLink.routes";
import { LEARNING_ROUTES } from "../../../src/shared/constants/routes/learning.routes";
import { NOTIFICATION_ROUTES } from "../../../src/shared/constants/routes/notification.routes";
import { closedAreasOf, type FeatureFlags } from "../../../src/shared/lib/featureFlags";
import { isReleaseRouteAvailable } from "../../../src/shared/lib/releaseFeatures";
import { SWITCHED_ROUTE_RULES } from "../../../src/shared/navigation/appAreas";
import { ADMINISTRATOR } from "../../data/navigation";
import { EVIDENCE_DIR, LEARNERS, RELEASE_CONFIGURED, TEACHER, type Account } from "../../data/release";
import { REAL_BACKEND } from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { watchErrors } from "../../utils/hostile";
import { api, once, runMark, shot, signInByScreen } from "../../utils/release";

/**
 * What the server's switches decide, checked against whatever the server says now. A switch is set in the
 * backend's environment, so no test changes one: run this file (and the navigation smoke, which covers the
 * menus and links) once for each state the stack is started in.
 */
test.skip(!REAL_BACKEND, "Needs a real backend.");

const CLOSED_TITLE = "This feature is turned off";
const SHOWN_MS = 15_000;
const SETTLE_MS = 1_500;
/** The heading alone: the same words are also announced in a live region. */
const closedTitle = (page: Page) => page.getByRole("heading", { name: CLOSED_TITLE });

async function flagsOf(page: Page): Promise<FeatureFlags> {
  const response = await page.request.get("/api/app-config");
  return ((await response.json()) as { featureFlags: FeatureFlags }).featureFlags;
}

async function settle(page: Page, path: string) {
  await page.goto(path);
  await page.locator("main").last().waitFor({ timeout: SHOWN_MS });
  await page.waitForTimeout(SETTLE_MS);
}

/** Not `shot`: a round's page counts down, so its animations never come to rest. */
const capture = (page: Page, name: string) =>
  page.screenshot({
    path: EVIDENCE_DIR ? `${EVIDENCE_DIR}/${name}.png` : test.info().outputPath(`${name}.png`),
    fullPage: true,
    animations: "disabled",
  });

const sectionOf = (prefix: string) =>
  prefix.startsWith("/studio") ? "teacher" : prefix.startsWith("/admin") ? "administrator" : "learner";

const ROLES: Record<string, Account | undefined> = {
  learner: LEARNERS[0],
  teacher: TEACHER,
  administrator: ADMINISTRATOR,
};

for (const [role, account] of Object.entries(ROLES)) {
  test(`a typed address of a switched ${role} screen matches the server`, async ({ page }, testInfo) => {
    test.skip(!account?.password, `No ${role} account in the environment.`);
    test.setTimeout(5 * 60_000);
    await signInByScreen(page, account as Account);
    const flags = await flagsOf(page);
    const closed = closedAreasOf(flags);
    testInfo.annotations.push({ type: "switched off", description: [...closed].join(", ") || "none" });
    const errors: string[] = [];
    let current = "";
    // An open screen given a made-up id answers "not found", so only the closed ones must be silent.
    const seen: string[] = [];
    watchErrors(page, seen, () => current);
    const rules = SWITCHED_ROUTE_RULES.filter(
      (rule) =>
        rule.prefix !== EXAM_LINK_ROUTES.root &&
        sectionOf(rule.prefix) === role &&
        isReleaseRouteAvailable(rule.prefix),
    );
    for (const rule of rules) {
      // Video assignments have no list of their own: like the to-do list's items, only an item has a screen.
      const isItemOnly = rule.isBelowOnly || rule.prefix === LEARNING_ROUTES.videoAssignments;
      const path = isItemOnly ? `${rule.prefix}/probe` : rule.prefix;
      const isClosed = rule.switches.some((key) => closed.has(key));
      current = path;
      const before = seen.length;
      await test.step(`${path} ${isClosed ? "closed" : "open"}`, async () => {
        await settle(page, `/en${path}`);
        await expect.soft(closedTitle(page), path).toHaveCount(isClosed ? 1 : 0);
        if (isClosed) {
          await expect.soft(page.getByRole("link", { name: "Back to home" }), path).toBeVisible();
          errors.push(...seen.slice(before));
        }
      });
    }
    expect(errors, "console errors on closed screens").toEqual([]);
  });
}

test("notification search is offered only while its switch is on", async ({ page }) => {
  test.skip(!ADMINISTRATOR.password, "No administrator account in the environment.");
  await signInByScreen(page, ADMINISTRATOR);
  const { notificationSearch } = await flagsOf(page);
  const errors: string[] = [];
  watchErrors(page, errors, () => NOTIFICATION_ROUTES.announcements);
  await settle(page, `/en${NOTIFICATION_ROUTES.announcements}`);
  // The posted notices are the list that can be searched; wait for it before counting the box.
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  const box = page.getByRole("main").locator('input[type="search"]');
  await expect(box).toHaveCount(notificationSearch ? 1 : 0);
  if (notificationSearch) {
    await box.fill("welcome");
    await page.waitForTimeout(SETTLE_MS);
  }
  await shot(page, test.info(), "switches-notifications");
  expect(errors, "console errors").toEqual([]);
});

test("the public page of an exam link follows the switches", async ({ page, browser, baseURL }) => {
  test.skip(!RELEASE_CONFIGURED, "Needs the release accounts.");
  test.setTimeout(3 * 60_000);
  await signInByScreen(page, TEACHER);
  const flags = await flagsOf(page);
  const visitor = await (await browser.newContext({ baseURL })).newPage();

  if (flags.exams === false) {
    await settle(visitor, `/en${EXAM_LINK_ROUTES.root}/probe`);
    await expect(closedTitle(visitor)).toBeVisible();
    await capture(visitor, "switches-link-closed");
    await visitor.context().close();
    return;
  }

  const mark = runMark();
  const set = await api<{ id: string }>(
    page,
    "POST",
    "/api/question-sets",
    {
      title: `Switch set ${mark}`,
      sections: [
        {
          title: "Part one",
          items: [
            {
              points: 5,
              question: {
                type: "SINGLE_CHOICE",
                prompt: "Which one is a colour?",
                language: "en",
                content: {
                  options: [
                    { id: "option-1", text: "Green" },
                    { id: "option-2", text: "Seven" },
                  ],
                },
                answerKey: { correctOptionIds: ["option-1"] },
              },
            },
          ],
        },
      ],
    },
    once(),
  );
  const round = await api<{ id: string }>(
    page,
    "POST",
    "/api/exam-rounds",
    {
      questionSetId: set.id,
      draft: false,
      settings: {
        audience: "LINK",
        classIds: [],
        mode: "EXAM",
        name: `Switch link ${mark}`,
        durationMinutes: 15,
        maxAttempts: 1,
        latePolicy: "REJECT",
        shuffleOptions: false,
        shuffleQuestions: false,
        releaseAtHandIn: false,
        release: { score: "FINAL", responses: "FINAL", answers: "FINAL", explanations: "FINAL" },
      },
    },
    once(),
  );
  const link = await api<{ code: string }>(page, "PUT", `/api/exam-rounds/${round.id}/link`, {
    enabled: true,
  });

  await settle(visitor, `/en${EXAM_LINK_ROUTES.root}/${link.code}`);
  const guestForm = visitor.getByRole("heading", { name: "Enter your name to start" });
  const signInOnly = visitor.getByRole("heading", { name: "Sign in to take this exam" });
  await expect(flags.guestExamLinks ? guestForm : signInOnly).toBeVisible();
  await expect(flags.guestExamLinks ? signInOnly : guestForm).toHaveCount(0);
  await capture(visitor, "switches-link-visitor");

  // The way offered to a visitor leads through sign-in back to the link, and the exam can be taken.
  if (!flags.guestExamLinks)
    await visitor
      .getByRole("main")
      .getByRole("link", { name: /sign in/i })
      .click();
  else await visitor.goto("/en/login");
  const learner = LEARNERS[1] as Account;
  await visitor.getByLabel(/^Email/).fill(learner.email);
  await visitor.getByLabel(/^Password/).fill(learner.password);
  await visitor.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(visitor).not.toHaveURL(/\/login/, { timeout: SHOWN_MS });
  await settle(visitor, `/en${EXAM_LINK_ROUTES.root}/${link.code}`);
  await expect(visitor.getByText(`Switch link ${mark}`).first()).toBeVisible();
  await expect(closedTitle(visitor)).toHaveCount(0);
  await expect(signInOnly).toHaveCount(0);
  await capture(visitor, "switches-link-member");
  await visitor.context().close();
});
