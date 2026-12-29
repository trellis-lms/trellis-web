import type { Browser, Page } from "@playwright/test";
import { RELEASE_FEATURES } from "../../../src/shared/lib/releaseFeatures";
import { ADMINISTRATOR } from "../../data/navigation";
import { LEARNERS, RELEASE_CONFIGURED, TEACHER, type Account } from "../../data/release";
import { REAL_BACKEND } from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { api, shot, signInByScreen } from "../../utils/release";

/**
 * Every release gate, in whatever position this build has it, and the server switches an administrator
 * holds. Run it with the NEXT_PUBLIC_FEATURE_* values of the build in this process. A closed feature has no
 * link and its pages are not found; an open, finished one has its entry and its pages open.
 */
test.describe.configure({ mode: "serial" });
test.skip(
  !REAL_BACKEND || !RELEASE_CONFIGURED || !ADMINISTRATOR.password,
  "Needs a real backend and accounts.",
);

type Gate = keyof typeof RELEASE_FEATURES;
/** `finished`: meant to ship, so an open one must work. The rest stay off and only need to stay hidden. */
const GATES: Record<Gate, { finished: boolean; pages: readonly string[]; entry: RegExp }> = {
  learning: { finished: false, pages: [], entry: /^$/ },
  studio: {
    finished: false,
    pages: [
      "/educators",
      "/studio/learners",
      "/studio/learners/1",
      "/studio/activity",
      "/studio/assessment-reviews",
      "/studio/grading/1",
      "/studio/question-bank/import",
    ],
    entry: /^\/(educators|studio\/(learners|activity))/,
  },
  adminPreview: {
    finished: false,
    pages: ["/admin-preview", "/admin-preview/ai/providers", "/admin-preview/roles"],
    entry: /^\/admin-preview/,
  },
  messaging: { finished: false, pages: ["/learn/messages", "/studio/messages"], entry: /\/messages/ },
  video: { finished: true, pages: ["/video", "/video/public"], entry: /^\/video(\/|$)/ },
  registration: { finished: true, pages: ["/register", "/verify-email"], entry: /^\/register/ },
  passwordRecovery: {
    finished: true,
    pages: ["/forgot-password", "/reset-password"],
    entry: /^\/forgot-password/,
  },
};

const open = async (browser: Browser, baseURL: string | undefined) =>
  (await browser.newContext({ baseURL })).newPage();

async function linksAfter(page: Page, path: string, into: Set<string>) {
  await page.goto(`/en${path === "/" ? "" : path}`);
  await page.locator("main").last().waitFor();
  await page.waitForTimeout(1_500);
  // A folded menu group keeps its links out of the page until it is opened.
  for (const group of await page.locator('nav button[aria-expanded="false"]').all())
    await group.click().catch(() => undefined);
  const links = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
      .filter((a) => a.origin === location.origin && !/^\/(api|_next)\//.test(a.pathname))
      .map((a) => a.pathname.replace(/^\/(vi|en|zh)(?=\/|$)/, "") || "/"),
  );
  for (const link of links) into.add(link);
}

test("release gates: closed means no link and no page, open means both", async ({ browser }, testInfo) => {
  test.setTimeout(8 * 60_000);
  const { baseURL } = testInfo.project.use;
  const links = new Set<string>();
  const visitor = await open(browser, baseURL);
  for (const path of ["/", "/about", "/login"]) await linksAfter(visitor, path, links);
  for (const [account, paths] of [
    [LEARNERS[0] as Account, ["/learn", "/learn/classes", "/account", "/notifications"]],
    [TEACHER, ["/studio/home", "/studio/cohorts", "/account"]],
    [ADMINISTRATOR, ["/admin", "/account"]],
  ] as const) {
    const page = await open(browser, baseURL);
    await signInByScreen(page, account);
    for (const path of paths) await linksAfter(page, path, links);
    await shot(page, testInfo, `switches-menu-${paths[0].split("/")[1]}`);
    await page.context().close();
  }

  const status = async (path: string) =>
    (await visitor.request.get(`/en${path === "/" ? "" : path}`)).status();
  for (const link of links) expect.soft(await status(link), `link to ${link}`).toBeLessThan(400);

  const report: string[] = [];
  for (const [gate, { finished, pages, entry }] of Object.entries(GATES)) {
    const isOpen = RELEASE_FEATURES[gate as Gate];
    const offered = [...links].filter((link) => entry.test(link));
    const statuses = [];
    for (const path of pages) statuses.push(`${path}=${await status(path)}`);
    report.push(
      `${gate}: ${isOpen ? "on" : "off"}; links ${offered.join(" ") || "none"}; ${statuses.join(" ")}`,
    );
    if (!isOpen) {
      expect.soft(offered, `${gate} off: links`).toEqual([]);
      expect
        .soft(
          statuses.filter((line) => !line.endsWith("=404")),
          `${gate} off: pages`,
        )
        .toEqual([]);
    } else if (finished) {
      expect.soft(offered.length, `${gate} on: entry`).toBeGreaterThan(0);
      expect
        .soft(
          statuses.filter((line) => !line.endsWith("=200")),
          `${gate} on: pages`,
        )
        .toEqual([]);
    }
  }
  console.log(`[switches]\n${report.join("\n")}`);
  testInfo.annotations.push({ type: "gates", description: report.join(" | ") });
  await visitor.context().close();
});

/** The backend keeps signing in and `/api/me` open during maintenance; everything else is refused. */
const OUTSIDE_ACCOUNT = "/api/videos/public?size=1";

type Maintenance = { enabled: boolean; title: string; message: string; version: number };

test("maintenance mode closes the app and the API to everyone but administrators", async ({
  browser,
}, testInfo) => {
  test.setTimeout(5 * 60_000);
  const { baseURL } = testInfo.project.use;
  const admin = await open(browser, baseURL);
  const learner = await open(browser, baseURL);
  const visitor = await open(browser, baseURL);
  await signInByScreen(admin, ADMINISTRATOR);
  await signInByScreen(learner, LEARNERS[0] as Account);
  const read = () => api<Maintenance>(admin, "GET", "/api/platform/maintenance");
  const write = async (values: Pick<Maintenance, "enabled" | "title" | "message">) =>
    api(admin, "PUT", "/api/platform/maintenance", { ...values, expectedVersion: (await read()).version });
  const before = await read();
  expect(before.enabled, "the stack starts outside maintenance").toBe(false);
  expect((await learner.request.get(OUTSIDE_ACCOUNT)).status()).toBe(200);
  try {
    await write({ enabled: true, title: "Short break", message: "Back in a few minutes." });
    await expect
      .poll(async () => (await learner.request.get(OUTSIDE_ACCOUNT)).status(), { timeout: 30_000 })
      .toBe(503);
    await expect(async () => {
      await visitor.goto("/en/login");
      await visitor.goto("/en");
      await expect(visitor.getByText("Back in a few minutes.")).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 90_000 });
    await shot(visitor, testInfo, "switches-maintenance-visitor");
    await learner.goto("/en/learn");
    await expect(learner.getByText("Back in a few minutes.")).toBeVisible();
    await shot(learner, testInfo, "switches-maintenance-learner");
    await admin.goto("/en/admin/settings/maintenance");
    await expect(admin.getByRole("switch").first()).toBeVisible();
  } finally {
    await write(before);
  }
  await expect
    .poll(async () => (await learner.request.get(OUTSIDE_ACCOUNT)).status(), { timeout: 30_000 })
    .toBe(200);
  for (const page of [admin, learner, visitor]) await page.context().close();
});

type AuthSettings = {
  authMethods: { password: boolean; google: boolean };
  googleConfigured: boolean;
  revision: number;
};

test("the sign-in method switches rule the screens and the API", async ({ browser }, testInfo) => {
  test.setTimeout(5 * 60_000);
  const { baseURL } = testInfo.project.use;
  const admin = await open(browser, baseURL);
  const visitor = await open(browser, baseURL);
  await signInByScreen(admin, ADMINISTRATOR);
  const read = () => api<AuthSettings>(admin, "GET", "/api/admin/settings/auth-methods");
  const write = async (methods: AuthSettings["authMethods"]) =>
    admin.request.put("/api/admin/settings/auth-methods", {
      data: { ...methods, expectedRevision: (await read()).revision, reason: "Release acceptance check" },
      headers: { Origin: new URL(admin.url()).origin },
    });
  const before = await read();
  const google = () =>
    visitor.getByRole("button", { name: /google/i }).or(visitor.getByRole("link", { name: /google/i }));
  const screen = async (path: string) => {
    await visitor.goto(path);
    await visitor.locator("main").last().waitFor();
    await visitor.waitForTimeout(1_500);
  };
  const origin = { Origin: baseURL ?? "" };
  const notes: string[] = [
    `configured=${before.googleConfigured}`,
    `start=${JSON.stringify(before.authMethods)}`,
  ];
  try {
    expect((await write({ password: true, google: false })).ok()).toBe(true);
    await screen("/en/login");
    await expect(google()).toHaveCount(0);
    const refused = await visitor.request.get("/api/auth/oauth/start?locale=en", { maxRedirects: 0 });
    notes.push(`google off: start=${refused.status()} ${refused.headers()["location"]?.split("?")[0] ?? ""}`);

    if (before.googleConfigured) {
      expect((await write({ password: true, google: true })).ok()).toBe(true);
      await expect(async () => {
        await screen("/en/login");
        await expect(google().first()).toBeVisible({ timeout: 2_000 });
      }).toPass({ timeout: 90_000 });
      await shot(visitor, testInfo, "switches-google-on");

      const off = await write({ password: false, google: true });
      notes.push(`password off: change=${off.status()} ${off.ok() ? "" : (await off.text()).slice(0, 200)}`);
      if (off.ok()) {
        await expect(async () => {
          await screen("/en/login");
          await expect(visitor.locator('input[type="password"]')).toHaveCount(0, { timeout: 2_000 });
        }).toPass({ timeout: 90_000 });
        await shot(visitor, testInfo, "switches-password-off");
        const login = await visitor.request.post("/api/auth/login", {
          data: LEARNERS[0],
          headers: origin,
        });
        notes.push(`password off: login=${login.status()}`);
        expect(login.ok()).toBe(false);
        await screen("/en/register");
        await expect(visitor.locator('input[type="password"]')).toHaveCount(0);
      }
    }
  } finally {
    expect((await write(before.authMethods)).ok(), "sign-in methods restored").toBe(true);
    console.log(`[switches] ${notes.join(" | ")}`);
  }
  await screen("/en/login");
  await expect(visitor.locator('input[type="password"]')).toHaveCount(1);
  for (const page of [admin, visitor]) await page.context().close();
});
