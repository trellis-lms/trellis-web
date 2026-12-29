import path from "node:path";
import type { Browser, Page, Response } from "@playwright/test";
import { EVIDENCE_DIR, LEARNERS, RELEASE_CONFIGURED, TEACHER, type Account } from "../../data/release";
import { ADMINISTRATOR } from "../../data/navigation";
import { REAL_BACKEND } from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { hostileIn, screenTexts } from "../../utils/hostile";
import { api, once, runMark, shot, signInByScreen } from "../../utils/release";

/**
 * What must not reach a person, on a real backend: the key of a video lesson's quiz before it is answered,
 * the key and other people's answers of a live challenge before a question closes, another person's feedback,
 * and whether an address already has an account.
 */
test.describe.configure({ mode: "serial" });
test.skip(!REAL_BACKEND || !RELEASE_CONFIGURED, "Needs a real backend and the accounts in the environment.");

const PHONE = { width: 375, height: 812 };
const KEY_FIELD =
  /\\?"(answerKey|correctOptionIds|correctChoices|acceptedAnswers|statementAnswers|explanation|isCorrect)\\?"\s*:\s*(?!null|\[\]|\\?"\\?")/;

type Created = { id: string };
type Frame = { type: string; data: Record<string, unknown> };

let mark: string;
let teacher: Page;
let player: Page;
let other: Page;
let classId: string;
let setId: string;
let roundId: string;
const secret = () => `zkey${mark}`;
const explanation = () => `zexplain${mark}`;
const prompt = (index: number) => `Privacy question ${index} ${mark}`;

async function open(browser: Browser, baseURL: string | undefined, viewport = { width: 1280, height: 800 }) {
  return (await browser.newContext({ baseURL, viewport })).newPage();
}

/** Every body the browser receives from here on, as text; the never-ending notification stream left out. */
function record(page: Page) {
  const bodies: { url: string; body: string }[] = [];
  const pending: Promise<unknown>[] = [];
  const read = (response: Response) => {
    if (response.url().includes("/notification-inbox/stream")) return;
    const type = response.headers()["content-type"] ?? "";
    if (!/json|html|text|x-component/.test(type)) return;
    pending.push(
      response.text().then(
        (body) => bodies.push({ url: response.url(), body }),
        () => undefined,
      ),
    );
  };
  page.on("response", read);
  return async () => {
    page.off("response", read);
    await Promise.all(pending);
    return bodies;
  };
}

const giveAway = (bodies: { url: string; body: string }[]) =>
  bodies
    // The notebook holds released answers of older exams; this run's are caught by its own markers.
    .filter(
      ({ url, body }) =>
        body.includes(secret()) ||
        body.includes(explanation()) ||
        (url.includes("/api/") && !url.includes("/api/me/mistakes") && KEY_FIELD.test(body)),
    )
    .map(({ url }) => new URL(url, "http://app").pathname);

const choice = (index: number) => ({
  points: 5,
  question: {
    type: "SINGLE_CHOICE",
    prompt: prompt(index),
    language: "en",
    explanation: explanation(),
    content: {
      options: [
        { id: "option-1", text: "lantern" },
        { id: "option-2", text: "saddle" },
      ],
    },
    answerKey: { correctOptionIds: ["option-1"] },
  },
});

test.beforeAll(async ({ browser }, testInfo) => {
  test.setTimeout(5 * 60_000);
  mark = runMark();
  const { baseURL } = testInfo.project.use;
  teacher = await open(browser, baseURL);
  player = await open(browser, baseURL, PHONE);
  other = await open(browser, baseURL);
  await signInByScreen(teacher, TEACHER);
  await signInByScreen(player, LEARNERS[1] as Account);
  await signInByScreen(other, LEARNERS[2] as Account);
  classId = (await api<Created>(teacher, "POST", "/api/classes", { name: `Privacy class ${mark}` }, once()))
    .id;
  for (const learner of [player, other]) {
    const invite = await api<{ code: string }>(
      teacher,
      "POST",
      `/api/classes/${classId}/invites`,
      {},
      once(),
    );
    await api(learner, "POST", "/api/class-invites/accept", { code: invite.code });
  }
  const short = {
    points: 5,
    question: {
      type: "SHORT_ANSWER",
      prompt: prompt(3),
      language: "en",
      content: {},
      answerKey: { acceptedAnswers: [secret()] },
    },
  };
  setId = (
    await api<Created>(
      teacher,
      "POST",
      "/api/question-sets",
      { title: `Privacy set ${mark}`, sections: [{ title: "S", items: [choice(1), choice(2), short] }] },
      once(),
    )
  ).id;
});

test.afterAll(async () => {
  for (const page of [teacher, player, other]) await page?.context().close();
});

test("the key of a video lesson's quiz does not reach a student before answering", async () => {
  test.setTimeout(3 * 60_000);
  roundId = (
    await api<Created>(
      teacher,
      "POST",
      "/api/exam-rounds",
      {
        questionSetId: setId,
        draft: false,
        settings: {
          audience: "CLASSES",
          classIds: [classId],
          mode: "EXAM",
          name: `Privacy quiz ${mark}`,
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
    )
  ).id;
  const library = await api<{
    items: { videoId: string; transcriptId: string; durationSeconds: number; language: string }[];
  }>(teacher, "GET", "/api/videos/public?size=20");
  const video = library.items.find((item) => item.language === "en" && item.transcriptId);
  if (!video) throw new Error("The backend holds no English transcript to build a lesson on.");
  const content = {
    videoId: video.videoId,
    transcriptId: video.transcriptId,
    language: "en",
    title: `Privacy lesson ${mark}`,
    durationSeconds: video.durationSeconds,
    cues: [{ startMs: 17_000, endMs: 24_000, text: `Hello lesson${mark} today.` }],
    keyCueIndexes: [0],
    words: [],
  };
  const lesson = await api<Created & { version: number }>(
    teacher,
    "POST",
    "/api/video-lessons",
    content,
    once(),
  );
  await api(teacher, "POST", `/api/video-lessons/${lesson.id}/revisions`, content, {
    "If-Match": `"${lesson.version}"`,
  });
  const assignment = await api<Created>(
    teacher,
    "POST",
    `/api/video-lessons/${lesson.id}/assignments`,
    {
      classIds: [classId],
      opensAt: new Date(Date.now() - 60_000).toISOString(),
      dueAt: new Date(Date.now() + 7 * 24 * 3_600_000).toISOString(),
      steps: ["WATCH"],
      quizRoundId: roundId,
    },
    once(),
  );

  const stop = record(player);
  const lessonPath = `/en/learn/assignments/video/${assignment.id}`;
  await player.goto(lessonPath);
  await expect(player.getByRole("heading", { level: 1, name: `Privacy lesson ${mark}` })).toBeVisible();
  await shot(player, test.info(), "privacy-quiz-lesson-375");
  await api(player, "PUT", `/api/me/video-assignments/${assignment.id}/sentences/0/watched`);
  await player.reload();
  await expect(player.getByText(`Privacy quiz ${mark}`).first()).toBeVisible();
  const rsc = await (await player.request.get(lessonPath, { headers: { RSC: "1" } })).text();
  await player.goto(`/en/learn/assignments/${roundId}`);
  await player
    .getByRole("link", { name: /start/i })
    .or(player.getByRole("button", { name: /start/i }))
    .first()
    .click();
  await expect(player.getByText(prompt(1))).toBeVisible();
  await shot(player, test.info(), "privacy-quiz-paper-375");
  const saved = player.waitForResponse((r) => /\/answers/.test(r.url()) && r.ok());
  await player
    .getByRole("radio", { name: /saddle/ })
    .first()
    .check();
  await saved;
  await player.getByRole("button", { name: "Hand in" }).filter({ visible: true }).first().click();
  await player
    .getByRole("alertdialog")
    .or(player.getByRole("dialog"))
    .getByRole("button", { name: "Hand in" })
    .click();
  await expect(player).toHaveURL(/handed-in|results/);
  await player.goto(lessonPath);
  await expect(player.getByRole("heading", { level: 1 })).toBeVisible();
  await player.waitForTimeout(1_500);
  const bodies = await stop();
  expect(bodies.length, "responses read").toBeGreaterThan(10);
  expect(giveAway([...bodies, { url: player.url(), body: rsc }])).toEqual([]);
});

/** A screen with a running countdown: `shot` would wait for the countdown to end. */
async function countingShot(page: Page, name: string) {
  const file = `${test.info().project.name}-${name}.png`;
  await page.screenshot({
    path: EVIDENCE_DIR ? path.join(EVIDENCE_DIR, file) : test.info().outputPath(file),
  });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect.soft(overflow, `${name}: sideways scroll in pixels`).toBeLessThanOrEqual(0);
  expect.soft(hostileIn(await screenTexts(page)), `${name}: machine text`).toEqual([]);
}

/** A second live connection, by hand: the frames as they arrive, in the page that holds the session. */
async function connect(page: Page, challengeId: string) {
  const ticket = await api<{ url: string; ticket: string }>(
    page,
    "POST",
    `/api/live-challenges/${challengeId}/tickets`,
  );
  await page.evaluate(({ url, ticket: value }) => {
    const state = window as unknown as { live: WebSocket; frames: unknown[] };
    state.frames = [];
    state.live = new WebSocket(url, ["trellis.live.v1", value]);
    state.live.onmessage = (event) => state.frames.push(JSON.parse(event.data as string));
  }, ticket);
  await frameOf(page, "room.snapshot");
}
const frames = (page: Page) =>
  page.evaluate(() => (window as unknown as { frames: unknown[] }).frames) as Promise<Frame[]>;
async function frameOf(page: Page, type: string, position?: number): Promise<Frame> {
  let found: Frame | undefined;
  await expect
    .poll(
      async () => {
        found = (await frames(page)).find(
          (frame) => frame.type === type && (position === undefined || frame.data.position === position),
        );
        return Boolean(found);
      },
      { timeout: 30_000, message: `no ${type}` },
    )
    .toBe(true);
  return found as unknown as Frame;
}
const send = (page: Page, type: string, data: unknown) =>
  page.evaluate(
    (message) => (window as unknown as { live: WebSocket }).live.send(message),
    JSON.stringify({ type, data }),
  );

test("a live challenge tells a player nothing before the question closes @phone", async () => {
  test.setTimeout(3 * 60_000);
  const challenge = await api<Created>(
    teacher,
    "POST",
    "/api/live-challenges",
    {
      classId,
      examId: setId,
      confirmExamInUse: true,
      settings: { secondsPerQuestion: 60, speedPoints: true, showLeaderboard: true },
    },
    once(),
  );
  const path = `/en/learn/live-challenges/${challenge.id}`;
  const stop = record(player);
  const received: Frame[] = [];
  player.on("websocket", (socket) =>
    socket.on("framereceived", ({ payload }) => received.push(JSON.parse(String(payload)) as Frame)),
  );
  await connect(teacher, challenge.id);
  await player.goto(path);
  await connect(other, challenge.id);
  await expect.poll(() => received.some((frame) => frame.type === "room.snapshot")).toBe(true);
  await shot(player, test.info(), "privacy-live-lobby-375");

  await send(teacher, "host.start", { phase: "LOBBY", position: 0 });
  const first = await frameOf(other, "question.open");
  const position = first.data.position as number;
  await send(other, "answer", { position, choices: ["option-1"] });
  await frameOf(other, "answer.accepted");
  await expect(player.getByText(prompt(1))).toBeVisible();
  await countingShot(player, "privacy-live-open-375");
  const reads = [];
  for (const url of [
    `/api/me/live-challenges/${challenge.id}`,
    `/api/live-challenges/${challenge.id}`,
    `/api/question-sets/${setId}`,
    "/api/me/live-challenges?first=20",
  ]) {
    const response = await player.request.get(url);
    reads.push({ url: response.url(), body: await response.text() });
  }
  const rsc = await player.request.get(path, { headers: { RSC: "1" } });
  reads.push({ url: rsc.url(), body: await rsc.text() });
  const early = JSON.stringify(received);
  expect(giveAway([...reads, { url: path, body: early }])).toEqual([]);
  expect(early, "other players' answers or figures before the close").not.toMatch(
    /"(correctChoices|optionCounts|answeredPlayerIds|answeredCount|leaderboard)"\s*:\s*\[?[^\]n,}]/,
  );
  expect(early).not.toContain("@example.test");
  expect(await player.locator("body").innerText()).not.toContain(explanation());

  // The last answer closes the question.
  await player
    .getByRole("button", { name: /saddle/ })
    .or(player.getByRole("radio", { name: /saddle/ }))
    .first()
    .click();
  await expect.poll(() => received.some((frame) => frame.type === "answer.accepted")).toBe(true);

  const closed = await frameOf(other, "question.closed", position);
  // The control: after the close the same player is told.
  await expect.poll(() => received.some((frame) => frame.type === "question.closed")).toBe(true);
  expect(closed.data.correctChoices).toEqual(["option-1"]);
  expect(closed.data.explanation).toBe(explanation());
  // The phone draws the verdict; the explanation is for the teacher's screen and the stored result.
  await expect(player.getByRole("status").first()).toBeVisible();
  await countingShot(player, "privacy-live-reveal-375");
  const told = JSON.stringify(received.filter((frame) => frame.type === "question.closed"));
  expect(told, "another player's own choices").not.toMatch(/"answeredPlayerIds"|@example\.test/);
  const mine = received.find((frame) => frame.type === "question.closed")?.data.you as { choices: string[] };
  expect(mine.choices).toEqual(["option-2"]);

  await send(teacher, "host.finish", { phase: "REVEAL", position });
  await frameOf(other, "room.finished");
  await stop();
});

/** Sends feedback from the screen the page is on and returns what left the browser. */
async function sendFeedback(page: Page, message: string, name: string) {
  const trigger = page.getByRole("button", { name: /send feedback/i }).filter({ visible: true });
  // On a phone the button sits in the menu.
  await expect(async () => {
    if ((await trigger.count()) === 0)
      await page
        .getByRole("button", { name: /menu|navigation/i })
        .filter({ visible: true })
        .first()
        .click();
    await expect(trigger.first()).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 30_000 });
  await trigger.first().click();
  const dialog = page.getByRole("dialog").filter({ has: page.getByRole("textbox") });
  await dialog.getByRole("textbox").fill(message);
  await countingShot(page, name);
  const sent = page.waitForRequest((r) => r.url().endsWith("/api/feedback") && r.method() === "POST");
  await dialog.getByRole("button", { name: /^send$/i }).click();
  const request = await sent;
  expect((await request.response())?.ok()).toBe(true);
  return request.postData() ?? "";
}

test("feedback from an exam link does not carry the link's code", async () => {
  test.setTimeout(2 * 60_000);
  const round = await api<Created>(
    teacher,
    "POST",
    "/api/exam-rounds",
    {
      questionSetId: setId,
      draft: false,
      settings: {
        audience: "LINK",
        classIds: [],
        mode: "EXAM",
        name: `Privacy link ${mark}`,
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
  const link = await api<{ code: string }>(teacher, "PUT", `/api/exam-rounds/${round.id}/link`, {
    enabled: true,
  });
  await player.goto(`/en/t/${link.code}`);
  await expect(player.getByText(`Privacy link ${mark}`).first()).toBeVisible();
  expect(await sendFeedback(player, `Privacy feedback ${mark}`, "privacy-feedback-link-375")).not.toContain(
    link.code,
  );
});

test("feedback is read by administrators only", async ({ browser }, testInfo) => {
  test.skip(!ADMINISTRATOR.password, "No administrator account in the environment.");
  const message = `Privacy feedback ${mark}`;
  for (const page of [other, teacher]) {
    const response = await page.request.get("/api/admin/feedback?first=20");
    expect(response.status()).toBe(403);
    expect(await response.text()).not.toContain(message);
    await page.goto("/en/admin/feedback");
    await page.waitForTimeout(2_000);
    await expect(page.getByText(message)).toHaveCount(0);
  }
  const visitor = await open(browser, testInfo.project.use.baseURL);
  expect((await visitor.request.get("/api/admin/feedback?first=20")).status()).toBe(401);
  const admin = await open(browser, testInfo.project.use.baseURL, PHONE);
  await signInByScreen(admin, ADMINISTRATOR);
  await admin.goto("/en/admin/feedback");
  await expect(admin.getByText(message).first()).toBeVisible();
  await shot(admin, testInfo, "privacy-admin-feedback-375");
  await visitor.context().close();
  await admin.context().close();
});

test("signing up answers the same for a new address and a known one", async ({ browser }, testInfo) => {
  const answers = [];
  for (const [name, email] of [
    ["new", `signup-${mark}@example.test`],
    ["known", (LEARNERS[1] as Account).email],
  ] as const) {
    const page = await open(browser, testInfo.project.use.baseURL, PHONE);
    await page.goto("/en/register");
    await page.getByRole("textbox", { name: "Display name" }).fill("Privacy visitor");
    await page.getByRole("textbox", { name: /email/i }).fill(email);
    await page.locator('input[type="password"]').fill(`Pw-${crypto.randomUUID()}`);
    const response = page.waitForResponse((r) => r.url().endsWith("/api/auth/register"));
    await page.locator('form button[type="submit"]').click();
    const answer = await response;
    await expect(page.getByRole("link", { name: /back to/i })).toBeVisible();
    await shot(page, testInfo, `privacy-signup-${name}-375`);
    answers.push({
      status: answer.status(),
      body: await answer.text(),
      cookies: (await page.context().cookies()).map((cookie) => cookie.name).sort(),
      screen: (await page.locator("main").last().innerText())
        .replace(email, "<address>")
        .replace(/\d+/g, "N"),
    });
    await page.context().close();
  }
  const [first, second] = answers;
  expect(first?.status).toBe(202);
  expect(second).toEqual(first);
});
