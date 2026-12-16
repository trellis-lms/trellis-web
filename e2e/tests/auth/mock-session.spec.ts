import { TEST_USERS, USER_KEYS } from "../../data/users";
import { REAL_BACKEND, SESSION_COOKIE } from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { AccountPage } from "../../pages/account.page";
import { LoginPage } from "../../pages/login.page";
import { AreaTag, TestTag } from "../../utils/test-tags";

test.skip(REAL_BACKEND, "Mock-mode session: the real backend run covers the cookie session.");

const MEMBER = TEST_USERS[USER_KEYS.MEMBER];

test(
  "mock mode still signs in with the sample accounts and keeps them across reload",
  { tag: [TestTag.P0, AreaTag.AUTH] },
  async ({ page, context }) => {
    const account = new AccountPage(page);
    await account.goto();
    await expect(page).toHaveURL(/\/en\/login/);
    await new LoginPage(page).signIn(MEMBER);
    await expect(page).toHaveURL("/en/account");
    await expect(account.email(MEMBER.email)).toBeVisible();
    await page.reload();
    await expect(account.email(MEMBER.email)).toBeVisible();
    // The mock backend answers in the page, so the BFF never runs and no session cookie exists.
    expect((await context.cookies()).some((cookie) => cookie.name === SESSION_COOKIE)).toBe(false);
    await account.signOut.click();
    await expect(page).toHaveURL(/\/en\/login/);
  },
);
