import type { Page } from "@playwright/test";
import { PERMISSIONS, type Permission } from "../../../src/entities/auth/auth.constants";
import type { AuthUser } from "../../../src/entities/auth/auth.types";
import { ADMINISTRATOR } from "../../data/navigation";
import { FIRST_ACCOUNTS, type Account } from "../../data/release";
import { REAL_BACKEND } from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { AdminUsersPage } from "../../pages/admin-users.page";
import { LoginPage } from "../../pages/login.page";
import { api, runMark, shot, signInByScreen } from "../../utils/release";

/**
 * A password somebody else set opens no session: its owner chooses another one first. Both ways one comes
 * to exist are walked: the accounts a new server starts with, and an administrator setting one.
 */
test.skip(!REAL_BACKEND, "Needs a real backend.");
test.skip(!FIRST_ACCOUNTS.password, "No freshly created first accounts in the environment.");
test.describe.configure({ mode: "serial" });

const CHOOSE_TITLE = "Choose your own password";
/** The backend allows five sign-ins a minute per email, and this path spends more than that. */
const LIMIT_WINDOW_MS = 90_000;

const fresh = () => `Own-${runMark()}-${crypto.randomUUID().slice(0, 8)}`;
const own = { student: fresh() };

/** Submits the sign-in form until it answers with what is expected, waiting out the sign-in limit. */
async function signInExpecting(page: Page, account: Account, answer: string) {
  const login = new LoginPage(page);
  await login.goto();
  await login.fill(account);
  await expect(async () => {
    await login.submit.click();
    await expect(page.getByText(answer).first()).toBeVisible({ timeout: 4_000 });
  }).toPass({ timeout: LIMIT_WINDOW_MS, intervals: [8_000] });
}

const sessionStatus = async (page: Page) => (await page.request.get("/api/auth/me")).status();

/** The step after a temporary password: refusals first, then the new password signs the person in. */
async function chooseOwn(page: Page, temporary: string, password: string, evidence?: string) {
  await expect(page.getByRole("heading", { name: CHOOSE_TITLE })).toBeVisible();
  expect(await sessionStatus(page), "no session before the new password").toBe(401);
  const first = page.getByLabel(/^New password/);
  const repeat = page.getByLabel(/^Repeat the new password/);
  const save = page.getByRole("button", { name: "Save and sign in" });
  await first.fill(temporary);
  await repeat.fill(temporary);
  await save.click();
  await expect(page.getByText("Choose a password different from the temporary one.").first()).toBeVisible();
  await first.fill(password);
  await repeat.fill(`${password}-typo`);
  await save.click();
  await expect(page.getByText("The two passwords are not the same.").first()).toBeVisible();
  if (evidence) await shot(page, test.info(), evidence);
  await repeat.fill(password);
  await expect(async () => {
    if (await save.isVisible()) await save.click();
    await expect(page).not.toHaveURL(/\/login/, { timeout: 4_000 });
  }).toPass({ timeout: LIMIT_WINDOW_MS, intervals: [8_000] });
  expect(await sessionStatus(page)).toBe(200);
  // Neither password goes into the address or the browser's storage.
  const kept = await page.evaluate(() =>
    JSON.stringify([location.href, { ...localStorage }, { ...sessionStorage }]),
  );
  expect(kept.includes(temporary) || kept.includes(password), "a password left in the browser").toBe(false);
}

const ROLES: readonly {
  role: "administrator" | "teacher" | "student";
  can: readonly Permission[];
  cannot: readonly Permission[];
}[] = [
  { role: "administrator", can: [PERMISSIONS.USER_SET_PASSWORD], cannot: [] },
  { role: "teacher", can: [PERMISSIONS.TEACH], cannot: [PERMISSIONS.USER_SET_PASSWORD] },
  { role: "student", can: [], cannot: [PERMISSIONS.TEACH, PERMISSIONS.USER_SET_PASSWORD] },
];

for (const { role, can, cannot } of ROLES) {
  test(`the first ${role} account chooses its own password at the first sign-in`, async ({
    page,
    browser,
    baseURL,
  }) => {
    test.setTimeout(6 * 60_000);
    const email = FIRST_ACCOUNTS[role];
    const password = role === "student" ? own.student : fresh();
    const temporary = { email, password: FIRST_ACCOUNTS.password };

    await signInExpecting(page, temporary, CHOOSE_TITLE);
    await chooseOwn(page, temporary.password, password, `first-${role}-choose`);
    const user = await api<AuthUser>(page, "GET", "/api/auth/me");
    for (const permission of can) expect(user.permissions, role).toContain(permission);
    for (const permission of cannot) expect(user.permissions, role).not.toContain(permission);
    await shot(page, test.info(), `first-${role}-signed-in`);

    const later = await (await browser.newContext({ baseURL })).newPage();
    await signInExpecting(later, temporary, "Email or password is incorrect.");
    await signInByScreen(later, { email, password });
    expect(await sessionStatus(later)).toBe(200);
    await later.context().close();
  });
}

test("an administrator sets a temporary password and the owner replaces it", async ({
  page,
  browser,
  baseURL,
}) => {
  test.skip(!ADMINISTRATOR.password, "No administrator account in the environment.");
  test.setTimeout(8 * 60_000);
  const email = FIRST_ACCOUNTS.student;
  const owner = await (await browser.newContext({ baseURL })).newPage();
  await signInByScreen(owner, { email, password: own.student });
  expect(await sessionStatus(owner)).toBe(200);

  await signInByScreen(page, ADMINISTRATOR);
  const users = new AdminUsersPage(page);
  await users.goto();
  await users.searchFor(email);
  // The row's link is the name, which a new account takes from its address.
  await users.row(email.split("@")[0] as string).click();
  await users.action("Set a new password").click();
  await users.dialog.getByRole("button", { name: "Generate" }).click();
  const temporary = await users.dialog.getByLabel(/^Temporary password/).inputValue();
  await users.dialog.getByLabel(/^Reason/).fill("Forgot the password, acceptance run");
  await users.dialog.getByRole("button", { name: "Set a new password", exact: true }).click();
  await expect(page.getByText("Temporary password set and the account signed out.").first()).toBeVisible();
  await expect(users.dialog).toHaveCount(0);
  await shot(page, test.info(), "admin-set-password");

  // The owner is signed out everywhere, and the password of before is gone.
  await expect.poll(() => sessionStatus(owner), { timeout: 30_000 }).toBe(401);
  const later = await (await browser.newContext({ baseURL })).newPage();
  await signInExpecting(later, { email, password: own.student }, "Email or password is incorrect.");
  await signInExpecting(later, { email, password: temporary }, CHOOSE_TITLE);
  await chooseOwn(later, temporary, fresh(), "admin-set-choose");
  await owner.context().close();
  await later.context().close();
});
