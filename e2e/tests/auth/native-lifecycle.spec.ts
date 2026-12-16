import type { BrowserContext, Page, Response } from "@playwright/test";
import { AUTH_API, AUTH_ERRORS, SESSION_HINT_STORAGE_KEY } from "../../../src/entities/auth/auth.constants";
import { SESSION_ERRORS } from "../../../src/shared/session/session.constants";
import { TEST_USERS, USER_KEYS, type TestUser } from "../../data/users";
import {
  BACKEND_ACCESS_TOKEN_TTL_SECONDS,
  BACKEND_LOGIN_URL,
  FOREIGN_ORIGIN,
  REAL_BACKEND,
  SESSION_COOKIE,
  TOKEN_PATTERN,
  UNKNOWN_ACCOUNT,
  WRONG_PASSWORD,
} from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { AccountPage } from "../../pages/account.page";
import { LoginPage } from "../../pages/login.page";
import { AreaTag, TestTag } from "../../utils/test-tags";

/**
 * TL-115: the BFF-held session against a real backend (see docs/tasks/TL-115). The tokens live
 * only in the sealed HttpOnly cookie, so these specs observe behaviour, never token values.
 * Serial on purpose: the backend runs the single-session policy, so a second sign-in of the same
 * account would end the session another test is still using.
 */
test.describe.configure({ mode: "serial" });
test.skip(!REAL_BACKEND, "Needs the isolated backend: set TRELLIS_E2E_REAL_BACKEND=1.");

const MEMBER = TEST_USERS[USER_KEYS.MEMBER];
const OTHER = TEST_USERS[USER_KEYS.ADMIN];
const ACCOUNT_PATH = "/en/account";
const LOGIN_URL = /\/en\/login/;
const EXPIRY_GRACE_SECONDS = 10;
const POLL_INTERVAL_MS = 1000;
const HISTORY_MARK = "from=history";
const ADMIN_PATH = "/en/admin";
const FORBIDDEN_COPY = "You do not have access here";
const HTTP = { OK: 200, NO_CONTENT: 204, UNAUTHORIZED: 401, FORBIDDEN: 403, REDIRECT: 307 } as const;
const JSON_BODY = { "Content-Type": "application/json" } as const;

test.use({ trace: "off", screenshot: "off", video: "off" });

/** Everything a page lets an observer see: console lines and every response body it received. */
function observe(page: Page) {
  const seen: string[] = [];
  page.on("console", (message) => seen.push(message.text()));
  page.on("response", async (response) => {
    seen.push(response.url(), await response.text().catch(() => ""));
  });
  return seen;
}

/** Opens a protected page signed out, so the proxy sends the visitor to sign-in with a return path. */
async function signIn(page: Page, user: TestUser = MEMBER) {
  const login = new LoginPage(page);
  const account = new AccountPage(page);
  await account.goto();
  await expect(page).toHaveURL(LOGIN_URL);
  await login.signIn(user);
  await expect(page).toHaveURL(ACCOUNT_PATH);
  await expect(account.email(user.email)).toBeVisible();
}

async function sessionCookie(context: BrowserContext) {
  return (await context.cookies()).find((cookie) => cookie.name === SESSION_COOKIE);
}

/** Polls until the backend itself rejects the held access token (a plain API call never refreshes). */
async function accessTokenExpired(context: BrowserContext) {
  await expect
    .poll(async () => (await context.request.get(AUTH_API.ME)).status(), {
      timeout: (BACKEND_ACCESS_TOKEN_TTL_SECONDS + EXPIRY_GRACE_SECONDS) * 1000,
      intervals: [POLL_INTERVAL_MS],
    })
    .toBe(HTTP.UNAUTHORIZED);
}

async function isRefresh(response: Response) {
  return new URL(response.url()).pathname === AUTH_API.REFRESH;
}

/** What a browser sends on a same-site write; without `Origin` the BFF refuses it (case 9). */
function sameOrigin(page: Page) {
  return { ...JSON_BODY, Origin: new URL(page.url()).origin };
}

async function bodyCode(response: { json: () => Promise<unknown> }) {
  return ((await response.json().catch(() => ({}))) as { code?: string }).code;
}

test(
  "1 sign-in shows the right user and a protected call succeeds",
  { tag: [TestTag.P0, AreaTag.AUTH] },
  async ({ page, context }) => {
    await signIn(page);
    const me = await context.request.get(AUTH_API.ME);
    expect(me.status()).toBe(HTTP.OK);
    expect(((await me.json()) as { email: string }).email).toBe(MEMBER.email);
    const cookie = await sessionCookie(context);
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/" });
    // A cookie larger than the browser limit would be dropped silently and the session would vanish.
    const sizeBytes = Buffer.byteLength(`${cookie?.name}=${cookie?.value}`);
    test.info().annotations.push({ type: "cookie-bytes", description: String(sizeBytes) });
    expect(sizeBytes).toBeLessThan(4096);
  },
);

test(
  "2 wrong password and unknown account give the same generic error",
  { tag: [AreaTag.AUTH] },
  async ({ page, context, request }) => {
    const seen = observe(page);
    const login = new LoginPage(page);
    await login.goto();
    for (const account of [{ email: MEMBER.email, password: WRONG_PASSWORD }, UNKNOWN_ACCOUNT]) {
      await login.signIn(account);
      await expect(login.invalidCredentials).toBeVisible();
    }
    const answers = [];
    for (const account of [{ ...MEMBER, password: WRONG_PASSWORD }, UNKNOWN_ACCOUNT]) {
      const response = await request.post(AUTH_API.LOGIN, { headers: sameOrigin(page), data: account });
      answers.push({ status: response.status(), code: await bodyCode(response) });
      expect(response.headers()["set-cookie"]).toBeUndefined();
    }
    expect(answers[0]).toEqual({ status: HTTP.UNAUTHORIZED, code: AUTH_ERRORS.INVALID_CREDENTIALS });
    expect(answers[1]).toEqual(answers[0]);
    expect(await sessionCookie(context)).toBeUndefined();
    const everything = seen.join("\n");
    expect(everything).not.toContain(WRONG_PASSWORD);
    expect(everything).not.toContain(UNKNOWN_ACCOUNT.password);
    expect(everything).not.toMatch(TOKEN_PATTERN);
  },
);

test("3 script cannot read any token", { tag: [AreaTag.AUTH] }, async ({ page, context }) => {
  const seen = observe(page);
  await signIn(page);
  await page.reload();
  const visible = await page.evaluate(() => ({
    cookie: document.cookie,
    local: JSON.stringify({ ...localStorage }),
    session: JSON.stringify({ ...sessionStorage }),
  }));
  expect(visible.cookie).not.toContain(SESSION_COOKIE);
  expect(`${visible.cookie}${visible.local}${visible.session}`).not.toMatch(TOKEN_PATTERN);
  expect(seen.join("\n")).not.toMatch(TOKEN_PATTERN);
  expect(await sessionCookie(context)).toBeDefined();
  const login = await context.request.post(AUTH_API.LOGIN, {
    headers: JSON_BODY,
    data: MEMBER,
  });
  expect(await login.text()).not.toMatch(TOKEN_PATTERN);
});

test("5a reload keeps the session", { tag: [TestTag.P0, AreaTag.AUTH] }, async ({ page }) => {
  await signIn(page);
  await page.reload();
  await expect(page).toHaveURL(ACCOUNT_PATH);
  await expect(new AccountPage(page).email(MEMBER.email)).toBeVisible();
});

test(
  "4a an expired access token is refreshed without the user noticing",
  { tag: [AreaTag.AUTH] },
  async ({ page, context }) => {
    await signIn(page);
    const before = (await sessionCookie(context))?.value;
    await accessTokenExpired(context);
    const refreshed = page.waitForResponse(isRefresh);
    await page.reload();
    expect((await refreshed).status()).toBe(HTTP.OK);
    await expect(page).toHaveURL(ACCOUNT_PATH);
    await expect(new AccountPage(page).email(MEMBER.email)).toBeVisible();
    expect((await sessionCookie(context))?.value).not.toBe(before);
    expect((await context.request.get(AUTH_API.ME)).status()).toBe(HTTP.OK);
  },
);

test(
  "4b the browser refreshes ahead of expiry when the hint says it is near",
  { tag: [AreaTag.AUTH] },
  async ({ page }) => {
    await signIn(page);
    const refreshed = page.waitForResponse(isRefresh);
    await page.evaluate(
      (key) => localStorage.setItem(key, JSON.stringify({ accessExpiresAt: Date.now() + 30_000 })),
      SESSION_HINT_STORAGE_KEY,
    );
    await page.reload();
    expect((await refreshed).status()).toBe(HTTP.OK);
    await expect(new AccountPage(page).email(MEMBER.email)).toBeVisible();
  },
);

test(
  "4c two tabs at expiry do not end the session as a replay",
  { tag: [AreaTag.AUTH] },
  async ({ page, context }) => {
    await signIn(page);
    const second = await context.newPage();
    await second.goto(ACCOUNT_PATH);
    await expect(new AccountPage(second).email(MEMBER.email)).toBeVisible();
    const refreshStatuses: number[] = [];
    const endedCodes: (string | undefined)[] = [];
    for (const tab of [page, second]) {
      tab.on("response", async (response) => {
        if (!(await isRefresh(response))) return;
        refreshStatuses.push(response.status());
        if (response.status() !== HTTP.OK) endedCodes.push(await bodyCode(response));
      });
    }
    await accessTokenExpired(context);
    await Promise.all([page.reload(), second.reload()]);
    await expect(new AccountPage(page).email(MEMBER.email)).toBeVisible();
    await expect(new AccountPage(second).email(MEMBER.email)).toBeVisible();
    expect(refreshStatuses).toContain(HTTP.OK);
    expect(endedCodes).not.toContain(AUTH_ERRORS.REFRESH_TOKEN_INVALID);
    expect(endedCodes).not.toContain(AUTH_ERRORS.SESSION_REPLACED);
    expect(await sessionCookie(context)).toBeDefined();
    expect((await context.request.get(AUTH_API.ME)).status()).toBe(HTTP.OK);
  },
);

test(
  "5b a tampered or foreign cookie is rejected and sends the visitor to sign-in",
  { tag: [AreaTag.AUTH] },
  async ({ page, context }) => {
    await signIn(page);
    const cookie = await sessionCookie(context);
    if (!cookie) throw new Error("No session cookie after sign-in");
    // Mid-value: the last base64url character can carry unused padding bits, so changing it may not change the bytes.
    const middle = Math.floor(cookie.value.length / 2);
    const flipped = `${cookie.value.slice(0, middle)}${cookie.value[middle] === "A" ? "B" : "A"}${cookie.value.slice(middle + 1)}`;
    for (const value of [flipped, "not-a-sealed-session"]) {
      await context.addCookies([{ ...cookie, value }]);
      expect((await context.request.get(AUTH_API.ME)).status()).toBe(HTTP.UNAUTHORIZED);
      await page.goto(ACCOUNT_PATH);
      await expect(page).toHaveURL(LOGIN_URL);
      expect(await sessionCookie(context)).toBeUndefined();
    }
  },
);

test(
  "6 a session replaced by a second sign-in redirects to sign-in",
  { tag: [AreaTag.AUTH] },
  async ({ page, browser }) => {
    await signIn(page);
    const elsewhere = await browser.newContext();
    const login = await elsewhere.request.post(new URL(AUTH_API.LOGIN, page.url()).href, {
      headers: sameOrigin(page),
      data: MEMBER,
    });
    expect(login.status()).toBe(HTTP.OK);
    expect(((await login.json()) as { previousSessionReplaced: boolean }).previousSessionReplaced).toBe(true);
    await page.reload();
    await expect(page).toHaveURL(LOGIN_URL);
    expect((await elsewhere.request.get(new URL(AUTH_API.ME, page.url()).href)).status()).toBe(HTTP.OK);
    await elsewhere.close();
  },
);

test(
  "7 sign-out revokes the backend session and clears the cookie",
  { tag: [TestTag.P0, AreaTag.AUTH] },
  async ({ page, context, browser }) => {
    await signIn(page);
    const cookie = await sessionCookie(context);
    if (!cookie) throw new Error("No session cookie after sign-in");
    // A second history entry, so Back after sign-out has a protected page to return to.
    await page.goto(`${ACCOUNT_PATH}?${HISTORY_MARK}`);
    const logout = page.waitForResponse((response) => response.url().endsWith(AUTH_API.LOGOUT));
    await new AccountPage(page).signOut.click();
    expect((await logout).status()).toBe(HTTP.NO_CONTENT);
    await expect(page).toHaveURL(LOGIN_URL);
    expect(await sessionCookie(context)).toBeUndefined();

    // The old cookie still opens (it is just sealed data); only the backend can say it is dead.
    const replay = await browser.newContext();
    await replay.addCookies([cookie]);
    const base = new URL(page.url()).origin;
    expect((await replay.request.get(`${base}${AUTH_API.ME}`)).status()).toBe(HTTP.UNAUTHORIZED);
    const refresh = await replay.request.post(`${base}${AUTH_API.REFRESH}`, {
      headers: { ...JSON_BODY, Origin: base },
      data: {},
    });
    expect(refresh.status()).toBe(HTTP.UNAUTHORIZED);
    await replay.close();

    await page.goBack();
    await expect(page).toHaveURL(LOGIN_URL);
    await expect(new AccountPage(page).email(MEMBER.email)).toHaveCount(0);
  },
);

test(
  "8 a protected page is redirected before render, and a forbidden one shows 403",
  { tag: [TestTag.P0, AreaTag.AUTH] },
  async ({ page, request }) => {
    const anonymous = await request.get(ACCOUNT_PATH, { maxRedirects: 0 });
    expect(anonymous.status()).toBe(HTTP.REDIRECT);
    expect(anonymous.headers().location).toMatch(LOGIN_URL);
    expect(await anonymous.text()).not.toContain(MEMBER.email);

    await signIn(page);
    await page.goto(ADMIN_PATH);
    await expect(page.getByText(FORBIDDEN_COPY, { exact: true })).toBeVisible();
  },
);

test(
  "9 cross-origin writes are refused and an injected Authorization is ignored",
  { tag: [AreaTag.AUTH] },
  async ({ page, context, request }) => {
    await signIn(page);
    const base = new URL(page.url()).origin;
    const foreign = { ...JSON_BODY, Origin: FOREIGN_ORIGIN };
    const refresh = await context.request.post(`${base}${AUTH_API.REFRESH}`, { headers: foreign, data: {} });
    expect(refresh.status()).toBe(HTTP.FORBIDDEN);
    expect(await bodyCode(refresh)).toBe(SESSION_ERRORS.CROSS_SITE_REFUSED);
    const write = await context.request.post(`${base}${AUTH_API.LOGOUT}`, { headers: foreign, data: {} });
    expect(write.status()).toBe(HTTP.FORBIDDEN);
    const proxied = await context.request.post(`${base}${AUTH_API.REGISTER}`, { headers: foreign, data: {} });
    expect(proxied.status()).toBe(HTTP.FORBIDDEN);
    // None of the refused calls touched the session.
    expect((await context.request.get(`${base}${AUTH_API.ME}`)).status()).toBe(HTTP.OK);

    // A real token of another account, injected by the client, never reaches the backend.
    const other = await context.request.post(BACKEND_LOGIN_URL, {
      headers: JSON_BODY,
      data: OTHER,
    });
    const injected = ((await other.json()) as { accessToken: string }).accessToken;
    const asMember = await context.request.get(`${base}${AUTH_API.ME}`, {
      headers: { Authorization: `Bearer ${injected}` },
    });
    expect(((await asMember.json()) as { email: string }).email).toBe(MEMBER.email);
    // The `request` fixture carries no cookie: the bearer alone must not authenticate anyone.
    const anonymous = await request.get(`${base}${AUTH_API.ME}`, {
      headers: { Authorization: `Bearer ${injected}` },
    });
    expect(anonymous.status()).toBe(HTTP.UNAUTHORIZED);
  },
);
