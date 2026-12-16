import type { APIRequestContext, Browser, BrowserContext, Page } from "@playwright/test";
import { AUTH_API } from "../../../src/entities/auth/auth.constants";
import { ADMIN_USERS_API } from "../../../src/entities/identityAdmin/users/adminUsers.constants";
import { HTTP_HEADERS } from "../../../src/shared/constants/http";
import { REAL_BACKEND } from "../../data/real-backend";
import { PLATFORM_ADMIN_USER, TEST_USERS, USER_KEYS, type TestUser } from "../../data/users";
import { expect, test } from "../../fixtures/base-test";
import { AdminUsersPage } from "../../pages/admin-users.page";
import { LoginPage } from "../../pages/login.page";
import { AreaTag, TestTag } from "../../utils/test-tags";

/**
 * The user directory against a real backend: an administrator finds the
 * reader, suspends and restores the account and ends one session, and a reader is kept out.
 * Serial on purpose: the cases share one account whose status the next case relies on.
 */
test.describe.configure({ mode: "serial" });
test.skip(!REAL_BACKEND, "Needs the isolated backend: set TRELLIS_E2E_REAL_BACKEND=1.");
test.use({ trace: "off", screenshot: "off", video: "off" });

const ADMIN = PLATFORM_ADMIN_USER;
const READER = TEST_USERS[USER_KEYS.MEMBER];
const READER_NAME = "Dev Reader";
const LOGIN_URL = /\/en\/login/;
const ACCOUNT_PATH = "/en/account";
const USERS_PATH = "/en/admin-preview/users";
const FORBIDDEN_COPY = "You do not have access here";
const HTTP = { OK: 200, UNAUTHORIZED: 401, FORBIDDEN: 403, NOT_FOUND: 404 } as const;
const JSON_BODY = { "Content-Type": "application/json" } as const;
const PHONE_WIDTH = 375;
const PHONE_HEIGHT = 800;
const RESTORE_REASON = "e2e cleanup";

async function signedInContext(
  browser: Browser,
  user: TestUser,
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({
    baseURL: process.env.E2E_BASE_URL ?? test.info().project.use.baseURL,
  });
  const page = await context.newPage();
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(user);
  await page.waitForURL((url) => !url.pathname.endsWith("/login"));
  return { context, page };
}

/** A write from the page's own origin, which the BFF's CSRF check requires. */
function sameOrigin(page: Page) {
  return { ...JSON_BODY, Origin: new URL(page.url()).origin };
}

async function accountOf(request: APIRequestContext, email: string) {
  const response = await request.get(ADMIN_USERS_API.LIST, { params: { q: email } });
  expect(response.status()).toBe(HTTP.OK);
  const { items } = (await response.json()) as { items: { id: string; email: string; status: string }[] };
  const account = items.find((item) => item.email === email);
  if (!account) throw new Error(`Seed account ${email} missing`);
  return account;
}

/** AGENTS.md: every layout is checked at 375 px, where the document must not scroll sideways. */
async function expectNoHorizontalScrollAtPhoneWidth(page: Page) {
  const original = page.viewportSize();
  await page.setViewportSize({ width: PHONE_WIDTH, height: PHONE_HEIGHT });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE_WIDTH);
  if (original) await page.setViewportSize(original);
}

let adminSession: { context: BrowserContext; page: Page };
let readerSession: { context: BrowserContext; page: Page } | null = null;
let readerId = "";

test.beforeAll(async ({ browser }) => {
  adminSession = await signedInContext(browser, ADMIN);
  readerId = (await accountOf(adminSession.page.request, READER.email)).id;
});

test.afterAll(async () => {
  // Leave the seed reader usable for the next run even when a case failed halfway.
  const { page } = adminSession;
  const reader = await accountOf(page.request, READER.email);
  if (reader.status === "DISABLED") {
    await page.request.post(ADMIN_USERS_API.RESTORE.replace(":userId", readerId), {
      headers: { ...sameOrigin(page), [HTTP_HEADERS.IDEMPOTENCY_KEY]: `cleanup-${Date.now()}` },
      data: { reason: RESTORE_REASON },
    });
  }
  await readerSession?.context.close();
  await adminSession.context.close();
});

test("1 the administrator searches for the reader", { tag: [TestTag.P0, AreaTag.ADMIN] }, async () => {
  const { page } = adminSession;
  const users = new AdminUsersPage(page);
  await users.goto();
  await users.searchFor(READER.email);
  // Only the search is debounced: the URL, and with it the request, follows after a pause.
  await expect(page).toHaveURL(/[?&]q=reader/);
  await expect(users.row(READER_NAME)).toBeVisible();
  await expect(users.row(READER_NAME)).toContainText("Active");
  await expect(users.row(ADMIN.email)).toHaveCount(0);
  await expectNoHorizontalScrollAtPhoneWidth(page);

  await users.row(READER_NAME).click();
  await expect(page.getByRole("heading", { name: READER_NAME })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/admin-preview/users/${readerId}$`));
  await expectNoHorizontalScrollAtPhoneWidth(page);
});

test("2 suspending the reader signs the reader out", { tag: [AreaTag.ADMIN] }, async ({ browser }) => {
  readerSession = await signedInContext(browser, READER);
  await readerSession.page.goto(ACCOUNT_PATH);
  await expect(readerSession.page.getByText(READER.email, { exact: true })).toBeVisible();

  const { page } = adminSession;
  const users = new AdminUsersPage(page);
  await users.tab("Sessions").click();
  await expect(page.getByText("Active", { exact: true }).first()).toBeVisible();

  await users.action("Suspend account").click();
  // The reason is required: an empty one is refused before anything is sent.
  await users.dialog.getByRole("button", { name: "Suspend account", exact: true }).click();
  await expect(users.form.getByText("Write a reason before you continue.")).toBeVisible();
  await users.confirmWithReason("Suspend account", "e2e: suspended by the directory spec");
  await expect(page.getByRole("status").filter({ hasText: "The account is suspended." })).toBeVisible();
  await expect(page.getByText("Suspended", { exact: true }).first()).toBeVisible();
  await expect(
    page.getByText("Ended by an administrator").or(page.getByText("Account was suspended")).first(),
  ).toBeVisible();

  // The reader's next request fails and the browser lands on sign-in.
  await readerSession.page.goto(ACCOUNT_PATH);
  await expect(readerSession.page).toHaveURL(LOGIN_URL);
  const attempt = await readerSession.context.request.post(AUTH_API.LOGIN, {
    headers: sameOrigin(readerSession.page),
    data: READER,
  });
  expect(attempt.ok()).toBe(false);
});

test(
  "3 restoring the reader lets the reader sign in again",
  { tag: [AreaTag.ADMIN] },
  async ({ browser }) => {
    const { page } = adminSession;
    const users = new AdminUsersPage(page);
    await users.action("Restore account").click();
    await users.confirmWithReason("Restore account", "e2e: restored by the directory spec");
    await expect(page.getByRole("status").filter({ hasText: "The account is restored." })).toBeVisible();
    await expect(page.getByText("Active", { exact: true }).first()).toBeVisible();

    await readerSession?.context.close();
    readerSession = await signedInContext(browser, READER);
    await readerSession.page.goto(ACCOUNT_PATH);
    await expect(readerSession.page.getByText(READER.email, { exact: true })).toBeVisible();
  },
);

test("4 the administrator ends one session", { tag: [AreaTag.ADMIN] }, async () => {
  const { page } = adminSession;
  const users = new AdminUsersPage(page);
  await page.reload();
  await users.tab("Sessions").click();
  const active = page.getByRole("main").getByRole("listitem").filter({ hasText: "Active" });
  await expect(active).toHaveCount(1);
  await active.getByRole("button", { name: "End session" }).click();
  await users.confirmWithReason("End session", "e2e: one session ended by the directory spec");
  await expect(page.getByRole("status").filter({ hasText: "The session is ended." })).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("listitem").filter({ hasText: "Ended by an administrator" }).first(),
  ).toBeVisible();

  // The reader's token no longer opens anything: the session behind it is over.
  const me = await readerSession?.context.request.get(AUTH_API.ME);
  expect(me?.status()).toBe(HTTP.UNAUTHORIZED);
});

test(
  "5 suspending your own account answers with the conflict message",
  { tag: [AreaTag.ADMIN] },
  async () => {
    const { page } = adminSession;
    const users = new AdminUsersPage(page);
    await users.goto();
    await users.searchFor(ADMIN.email);
    await users.row("Dev Admin").click();
    await expect(page.getByRole("heading", { name: "Dev Admin" })).toBeVisible();
    await users.action("Suspend account").click();
    await users.confirmWithReason("Suspend account", "e2e: this must be refused");
    await expect(users.form.getByRole("alert")).toContainText("You cannot suspend your own account.");
    // Still signed in and still active.
    expect((await page.request.get(AUTH_API.ME)).status()).toBe(HTTP.OK);
  },
);

test("6 the administrator assigns and removes a role", { tag: [AreaTag.ADMIN] }, async () => {
  const { page } = adminSession;
  const users = new AdminUsersPage(page);
  await page.goto(`/en/admin-preview/users/${readerId}`);
  await users.tab("Access").click();
  const staff = page.getByRole("main").getByRole("listitem").filter({ hasText: "Staff" });
  await expect(staff).toHaveCount(0);

  await users.action("Assign role").click();
  await users.dialog.getByRole("combobox", { name: "Role" }).click();
  await page.getByRole("option", { name: "Staff" }).click();
  await users.dialog.getByRole("button", { name: "Assign role", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "The role is assigned." })).toBeVisible();
  await expect(staff).toHaveCount(1);

  await staff.getByRole("button", { name: "Remove role" }).click();
  await users.dialog.getByRole("button", { name: "Remove role", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "The role is removed." })).toBeVisible();
  await expect(staff).toHaveCount(0);
});

test(
  "7 a reader opening the directory gets 403 and no data",
  { tag: [AreaTag.ADMIN] },
  async ({ browser }) => {
    const reader = await signedInContext(browser, READER);
    try {
      const api = await reader.context.request.get(ADMIN_USERS_API.LIST);
      expect([HTTP.FORBIDDEN, HTTP.NOT_FOUND]).toContain(api.status());

      await reader.page.goto(USERS_PATH);
      await expect(reader.page.getByRole("heading", { name: FORBIDDEN_COPY })).toBeVisible();
      await expect(reader.page.getByLabel("Find a user")).toHaveCount(0);
      await expect(reader.page.getByText(ADMIN.email)).toHaveCount(0);
    } finally {
      await reader.context.close();
    }
  },
);
