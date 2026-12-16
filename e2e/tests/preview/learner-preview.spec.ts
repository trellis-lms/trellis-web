import {
  expect,
  test,
  type APIRequestContext,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test";

/**
 * Learner preview against an isolated real backend (see docs/guide/how-to-add.md#e2e-on-a-real-backend).
 * Needs E2E_BASE_URL (the web app) and E2E_MAILPIT_URL (the stack's mail catcher); skipped otherwise.
 * It creates its own accounts and course, so run it on a fresh stack.
 */
const mailpit = process.env.E2E_MAILPIT_URL;
const PASSWORD = "Preview-test-password-123!";
/** The Studio screens are still fixture-driven, so they know this slug, not the backend's generated code. */
const STUDIO_SLUG = "chinese-for-beginners";
const PREVIEW_HEADER = "trellis-preview";
const PREVIEW_BUTTON = "Preview as learner";
const NOT_AVAILABLE = "Not available in preview";

type Account = { email: string; name: string };
type Seen = { url: string; method: string; preview: string | undefined };

test.describe.configure({ mode: "serial" });
test.use({ trace: "off", screenshot: "off", video: "off" });

let owner: Account;
let other: Account;
let courseCode: string;
let courseId: string;
let ownerContext: BrowserContext;
let ownerPage: Page;
const seen: Seen[] = [];

function origin(): string {
  return new URL(process.env.E2E_BASE_URL ?? "").origin;
}

async function deliveredToken(request: APIRequestContext, email: string): Promise<string> {
  let token: string | undefined;
  await expect
    .poll(
      async () => {
        const list = (await (await request.get(`${mailpit}/api/v1/messages`)).json()) as {
          messages: { ID: string; To: { Address: string }[] }[];
        };
        const id = list.messages.find((message) => message.To.some((to) => to.Address === email))?.ID;
        if (!id) return false;
        const text = (
          (await (await request.get(`${mailpit}/api/v1/message/${id}`)).json()) as { Text: string }
        ).Text;
        token = text.match(/token=([^\s&]+)/)?.[1];
        return Boolean(token);
      },
      { timeout: 25_000 },
    )
    .toBe(true);
  return token ?? "";
}

async function register(request: APIRequestContext, label: string): Promise<Account> {
  const account = { email: `${label}-${crypto.randomUUID()}@example.test`, name: `Preview ${label}` };
  const headers = { Origin: origin() };
  const created = await request.post("/api/auth/register", {
    headers,
    data: { displayName: account.name, email: account.email, password: PASSWORD },
  });
  expect(created.status()).toBe(201);
  const verified = await request.post("/api/auth/verify-email", {
    headers,
    data: { token: await deliveredToken(request, account.email) },
  });
  expect(verified.status()).toBe(204);
  return account;
}

async function signIn(page: Page, account: Account): Promise<void> {
  await page.goto("/en/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).last().click();
  await expect(page).toHaveURL(/\/en\/account/);
}

/** The Studio fixtures name the course by slug; this points those two lookups at the real course. */
async function aliasStudioCourse(context: BrowserContext): Promise<void> {
  await context.route(new RegExp(`/api/(learn/)?courses/${STUDIO_SLUG}(\\?|$)`), (route) =>
    route.continue({ url: route.request().url().replace(STUDIO_SLUG, courseCode) }),
  );
}

async function newSignedInContext(browser: Browser, account: Account): Promise<[BrowserContext, Page]> {
  const context = await browser.newContext({ baseURL: process.env.E2E_BASE_URL });
  await aliasStudioCourse(context);
  const page = await context.newPage();
  page.on("request", (request) => {
    if (request.url().includes("/api/")) {
      seen.push({
        url: new URL(request.url()).pathname,
        method: request.method(),
        preview: request.headers()[PREVIEW_HEADER],
      });
    }
  });
  await signIn(page, account);
  return [context, page];
}

async function startPreviewByApi(page: Page): Promise<string> {
  const started = await page.request.post("/api/previews", {
    headers: { Origin: origin(), "Idempotency-Key": crypto.randomUUID() },
    data: { audience: "LEARNER", resourceType: "course", resourceId: courseId, contentVersion: "DRAFT" },
  });
  expect(started.status()).toBe(201);
  return ((await started.json()) as { id: string }).id;
}

test.skip(!mailpit, "Start the isolated backend and Mailpit, then set E2E_BASE_URL and E2E_MAILPIT_URL.");

test.beforeAll(async ({ browser, request }) => {
  test.setTimeout(180_000);
  owner = await register(request, "owner");
  other = await register(request, "other");
  [ownerContext, ownerPage] = await newSignedInContext(browser, owner);
  const created = await ownerPage.request.post("/api/courses", {
    headers: { Origin: origin() },
    data: { name: "Chinese for beginners", description: "Greetings and numbers.\nA first month of study." },
  });
  expect(created.status()).toBe(201);
  ({ code: courseCode, id: courseId } = (await created.json()) as { code: string; id: string });
});

test.afterAll(async () => {
  await ownerContext?.close();
});

test("the owner previews their own draft course", async () => {
  test.setTimeout(120_000);
  await ownerPage.goto(`/en/studio/courses/${STUDIO_SLUG}`);
  await ownerPage.getByRole("button", { name: PREVIEW_BUTTON }).click();
  await expect(ownerPage).toHaveURL(/\/en\/preview\/\d+\?course=/);
  await expect(ownerPage.getByRole("heading", { name: "Chinese for beginners" })).toBeVisible();
  await expect(ownerPage.getByText("You are previewing as a learner")).toBeVisible();
  await expect(ownerPage.getByText("Draft version")).toBeVisible();
  await expect(ownerPage.getByText(NOT_AVAILABLE).first()).toBeVisible();
});

test("refresh keeps the preview and back returns to Studio", async () => {
  const url = ownerPage.url();
  await ownerPage.reload();
  await expect(ownerPage).toHaveURL(url);
  await expect(ownerPage.getByRole("heading", { name: "Chinese for beginners" })).toBeVisible();
  await ownerPage.goBack();
  await expect(ownerPage).toHaveURL(/\/en\/studio\/courses\//);
  await ownerPage.goForward();
  await expect(ownerPage.getByRole("heading", { name: "Chinese for beginners" })).toBeVisible();
});

test("the preview fits a 375 px phone", async () => {
  await ownerPage.setViewportSize({ width: 375, height: 812 });
  await expect(ownerPage.getByRole("button", { name: "Exit preview" })).toBeVisible();
  expect(await ownerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await ownerPage.setViewportSize({ width: 1280, height: 720 });
});

test("an unsafe request under the lens is refused", async () => {
  const previewId = new URL(ownerPage.url()).pathname.split("/").pop() ?? "";
  const refused = await ownerPage.request.post("/api/courses", {
    headers: { Origin: origin(), [PREVIEW_HEADER]: previewId },
    data: { name: "Not created", description: "A preview is read-only." },
  });
  expect(refused.status()).toBe(403);
  expect(((await refused.json()) as { code: string }).code).toBe("PREVIEW_READ_ONLY");
});

test("exit ends the preview and returns to Studio", async () => {
  const previewId = new URL(ownerPage.url()).pathname.split("/").pop() ?? "";
  await ownerPage.getByRole("button", { name: "Exit preview" }).click();
  await expect(ownerPage).toHaveURL(/\/en\/studio$/);
  await ownerPage.goto(`/en/preview/${previewId}?course=${STUDIO_SLUG}`);
  await expect(ownerPage.getByRole("heading", { name: "This preview has ended" })).toBeVisible();
});

test("another user has no entry point and cannot open the preview", async ({ browser }) => {
  test.setTimeout(120_000);
  const previewId = await startPreviewByApi(ownerPage);
  const [context, page] = await newSignedInContext(browser, other);
  try {
    await page.goto(`/en/studio/courses/${STUDIO_SLUG}`);
    await expect(page.getByRole("button", { name: "Save draft" })).toBeVisible();
    await expect(page.getByRole("button", { name: PREVIEW_BUTTON })).toHaveCount(0);
    const capabilities = (await (
      await page.request.get(`/api/me/capabilities?scope=course:${courseId}`)
    ).json()) as {
      permissions: string[];
    };
    expect(capabilities.permissions).not.toContain("course:preview");

    await page.goto(`/en/preview/${previewId}?course=${STUDIO_SLUG}`);
    await expect(page.getByRole("heading", { name: "Preview not found" })).toBeVisible();
  } finally {
    await context.close();
  }
});

test("signing out ends the preview", async () => {
  test.setTimeout(120_000);
  const previewId = await startPreviewByApi(ownerPage);
  await ownerPage.goto("/en/account");
  await ownerPage.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(ownerPage).toHaveURL(/\/en\/(login|$)/);
  await signIn(ownerPage, owner);
  await ownerPage.goto(`/en/preview/${previewId}?course=${STUDIO_SLUG}`);
  await expect(ownerPage.getByRole("heading", { name: "This preview has ended" })).toBeVisible();
});

test("only the lens-bound course read carries the preview header", () => {
  const withHeader = seen.filter((request) => request.preview);
  expect(withHeader.length).toBeGreaterThan(0);
  expect(withHeader.filter((request) => !request.url.startsWith("/api/learn/courses/"))).toEqual([]);
});
