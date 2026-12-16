import { test, expect, type APIRequestContext, type Browser, type Page } from "@playwright/test";

/**
 * Runs against the real stack (backend with the dev seed, web with NEXT_PUBLIC_MOCK_DOMAINS=false):
 *   E2E_BASE_URL=http://localhost:3100 E2E_REAL_BACKEND=true E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... \
 *     npx playwright test e2e/tests/maintenance
 * The mock backend cannot prove the 503 gate, so the spec skips itself without these.
 */
const realBackend = process.env.E2E_REAL_BACKEND === "true";
const adminEmail = process.env.E2E_ADMIN_EMAIL ?? "";
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "";
const readerPassword = process.env.E2E_READER_PASSWORD ?? "";

const BASE_URL = process.env.E2E_BASE_URL ?? "";
const LOGIN_PATH = "/en/login";
const HOME_PATH = "/en";
const ADMIN_MAINTENANCE_PATH = "/en/admin-preview/settings/maintenance";
const MAINTENANCE_API = "/api/platform/maintenance";
const GATED_API = "/api/notifications";
const HTTP_UNAVAILABLE = 503;
const HTTP_UNAUTHORIZED = 401;
const READER_EMAIL = "reader@example.test";
const MAINTENANCE_CODE = "MAINTENANCE_MODE";
const TITLE = "Scheduled upgrade (e2e)";
const MESSAGE = "We are upgrading the platform. Back shortly (e2e).";

test.describe.configure({ mode: "serial" });
test.use({ trace: "off", screenshot: "off", video: "off" });

async function signIn(page: Page) {
  await page.goto(LOGIN_PATH);
  await page.getByLabel("Email").fill(adminEmail);
  await page.getByLabel("Password").fill(adminPassword);
  await page.getByRole("button", { name: "Sign in" }).last().click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"));
}

/** A save from "another administrator": same session, no UI, so this tab's form is left stale. */
async function saveAsAdmin(page: Page, body: { enabled: boolean; title: string; message: string }) {
  const current = await (await page.request.get(MAINTENANCE_API)).json();
  return page.request.put(MAINTENANCE_API, {
    // The BFF refuses a write whose Origin is not the app's.
    headers: { Origin: new URL(page.url() === "about:blank" ? BASE_URL : page.url()).origin },
    data: { ...body, expectedVersion: current.version },
  });
}

async function visitorPage(browser: Browser) {
  const context = await browser.newContext({ baseURL: process.env.E2E_BASE_URL });
  return { context, page: await context.newPage() };
}

test.describe("maintenance mode on the real stack", () => {
  test.skip(
    !realBackend || !adminEmail || !adminPassword || !readerPassword,
    "Needs the real stack and seed admin credentials.",
  );

  let admin: Page;
  let reader: APIRequestContext;
  let visitor: Awaited<ReturnType<typeof visitorPage>>;

  test.beforeAll(async ({ browser, playwright: { request } }) => {
    const context = await browser.newContext({ baseURL: process.env.E2E_BASE_URL });
    admin = await context.newPage();
    visitor = await visitorPage(browser);
    await signIn(admin);
    reader = await request.newContext({
      baseURL: process.env.E2E_BASE_URL,
      extraHTTPHeaders: { Origin: BASE_URL },
    });
    const login = await reader.post("/api/auth/login", {
      data: { email: READER_EMAIL, password: readerPassword },
    });
    expect(login.ok()).toBe(true);
  });

  test.afterAll(async () => {
    // Leave the platform open even when a case failed halfway.
    const current = await (await admin.request.get(MAINTENANCE_API)).json();
    if (current.enabled) await saveAsAdmin(admin, { enabled: false, title: "", message: "" });
    await admin.context().close();
    await visitor.context.close();
    await reader.dispose();
  });

  test("1. admin enables the mode with a message", async () => {
    await admin.goto(ADMIN_MAINTENANCE_PATH);
    await expect(admin.getByText("The platform is open")).toBeVisible();
    await admin.getByLabel("Enable maintenance mode").click();
    await admin.getByLabel("Notice title").fill(TITLE);
    await admin.getByLabel("Message for visitors").fill(MESSAGE);
    await admin.getByRole("button", { name: "Save changes" }).click();
    await expect(admin.getByRole("status").filter({ hasText: "Maintenance settings saved." })).toBeVisible();
    await expect(admin.getByText("Maintenance is on")).toBeVisible();
  });

  test("2. a visitor sees the maintenance page and the API answers 503", async () => {
    await visitor.page.goto(HOME_PATH);
    await expect(visitor.page.getByRole("heading", { name: TITLE })).toBeVisible();
    await expect(visitor.page.getByText(MESSAGE)).toBeVisible();

    // The gate runs after authentication, so an anonymous call is still a plain 401: the 503 is for
    // a signed-in user without the permission.
    expect((await visitor.context.request.get(GATED_API)).status()).toBe(HTTP_UNAUTHORIZED);
    const response = await reader.get(GATED_API);
    expect(response.status()).toBe(HTTP_UNAVAILABLE);
    expect((await response.json()).code).toBe(MAINTENANCE_CODE);
    expect(Number(response.headers()["retry-after"])).toBeGreaterThan(0);
    const status = await visitor.context.request.get(MAINTENANCE_API);
    expect(status.status()).toBe(200);
    expect((await status.json()).enabled).toBe(true);
  });

  test("3. the admin still navigates normally", async () => {
    await admin.goto(HOME_PATH);
    await expect(admin.getByRole("heading", { name: TITLE })).toHaveCount(0);
    await expect(admin.locator("main, body").first()).toBeVisible();
    const response = await admin.request.get(GATED_API);
    expect(response.status()).not.toBe(HTTP_UNAVAILABLE);
    await admin.goto(ADMIN_MAINTENANCE_PATH);
    await expect(admin.getByText("Maintenance is on")).toBeVisible();
  });

  test("4. a stale save gets the conflict message", async () => {
    await expect(admin.getByLabel("Message for visitors")).toHaveValue(MESSAGE);
    // Another administrator saves first; this tab has not refetched yet (60 s poll), so its version is stale.
    const bumped = await saveAsAdmin(admin, {
      enabled: true,
      title: TITLE,
      message: `${MESSAGE} (edited elsewhere)`,
    });
    expect(bumped.status()).toBe(200);

    await admin.getByLabel("Message for visitors").fill(`${MESSAGE} (my edit)`);
    await admin.getByRole("button", { name: "Save changes" }).click();
    await expect(
      admin.getByRole("alert").filter({ hasText: "changed in another tab" }).first(),
    ).toBeVisible();
  });

  test("5. the admin disables the mode", async () => {
    await admin.getByRole("button", { name: "Load current settings" }).click();
    await admin.getByLabel("Enable maintenance mode").click();
    await admin.getByRole("button", { name: "Save changes" }).click();
    await expect(admin.getByRole("status").filter({ hasText: "Maintenance settings saved." })).toBeVisible();
    await expect(admin.getByText("The platform is open")).toBeVisible();
  });

  test("6. the visitor is back to normal", async () => {
    await visitor.page.reload();
    await expect(visitor.page.getByRole("heading", { name: TITLE })).toHaveCount(0);
    const response = await reader.get(GATED_API);
    expect(response.status()).not.toBe(HTTP_UNAVAILABLE);
    const status = await visitor.context.request.get(MAINTENANCE_API);
    expect((await status.json()).enabled).toBe(false);
  });
});
