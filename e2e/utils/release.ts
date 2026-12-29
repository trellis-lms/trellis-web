import path from "node:path";
import { expect, type APIResponse, type Browser, type Page, type TestInfo } from "@playwright/test";
import { AUTH_API } from "../../src/entities/auth/auth.constants";
import { HTTP_HEADERS } from "../../src/shared/constants/http";
import { EVIDENCE_DIR, type Account } from "../data/release";
import { LoginPage } from "../pages/login.page";

const RATE_LIMITED = 429;
/** The backend allows five sign-ins a minute per email. */
const SIGN_IN_WINDOW_MS = 75_000;

/** One short unique mark per test process, carried by every record the run creates. */
export const runMark = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

/** The web app's own origin, as its write check expects it from a browser. */
const origin = (page: Page) => new URL(page.url()).origin;

/**
 * A call through the web app with the page's session, for data the path needs but does not test.
 * `page.request` does not pass a service worker, so an answer proves the server side holds the data.
 */
export async function api<T>(
  page: Page,
  method: "GET" | "POST" | "PUT",
  url: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<T> {
  const response: APIResponse = await page.request.fetch(url, {
    method,
    data: body === undefined ? undefined : JSON.stringify(body),
    headers: { "Content-Type": "application/json", Origin: origin(page), ...headers },
  });
  const text = await response.text();
  expect(response.ok(), `${method} ${url} -> ${response.status()} ${text.slice(0, 300)}`).toBe(true);
  return (text ? JSON.parse(text) : undefined) as T;
}

export const once = () => ({ [HTTP_HEADERS.IDEMPOTENCY_KEY]: crypto.randomUUID() });

/** Signs in without the screen, for accounts that only fill a class. */
export async function signInByApi(browser: Browser, baseURL: string, account: Account): Promise<Page> {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  await page.goto("/en/login");
  await expect
    .poll(
      async () =>
        (
          await page.request.post(AUTH_API.LOGIN, {
            data: account,
            headers: { Origin: origin(page) },
          })
        ).status(),
      { timeout: SIGN_IN_WINDOW_MS, intervals: [5_000] },
    )
    .not.toBe(RATE_LIMITED);
  return page;
}

/** Signs in on the sign-in screen, waiting out the sign-in limit when earlier runs used it up. */
export async function signInByScreen(page: Page, account: Account): Promise<void> {
  const login = new LoginPage(page);
  await login.goto();
  await login.fill(account);
  await expect(async () => {
    if (new URL(page.url()).pathname.endsWith("/login")) await login.submit.click();
    await expect(page).not.toHaveURL(/\/login/, { timeout: 4_000 });
  }).toPass({ timeout: SIGN_IN_WINDOW_MS, intervals: [8_000] });
}

/**
 * A screenshot of the settled screen, and the checks that hold for every screen: it does not scroll
 * sideways, and it prints no translation key or backend code.
 */
export async function shot(page: Page, testInfo: TestInfo, name: string): Promise<void> {
  // Entrance animations start from invisible; a capture in the middle of one shows a blank page.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((a) => a.playState !== "running" || a.effect?.getComputedTiming().endTime === Infinity),
  );
  const file = `${testInfo.project.name}-${name}.png`;
  await page.screenshot({
    path: EVIDENCE_DIR ? path.join(EVIDENCE_DIR, file) : testInfo.outputPath(file),
    fullPage: true,
    animations: "disabled",
  });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect.soft(overflow, `${name}: sideways scroll in pixels`).toBeLessThanOrEqual(0);
  const text = await page.locator("body").innerText();
  expect
    .soft(text.match(/\b[A-Z]{3,}_[A-Z_]{3,}\b|\bMISSING_MESSAGE\b|\[object Object\]/g), `${name}: raw codes`)
    .toBeNull();
}
