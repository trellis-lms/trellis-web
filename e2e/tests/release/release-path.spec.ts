import type { Page } from "@playwright/test";
import { PERMISSIONS } from "../../../src/entities/auth/auth.constants";
import { ADMINISTRATOR } from "../../data/navigation";
import { LEARNERS, MINIMUM_LEARNERS, RELEASE_CONFIGURED, TEACHER, type Account } from "../../data/release";
import { BACKEND_ORIGIN, REAL_BACKEND } from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { watchErrors } from "../../utils/hostile";
import { api, once, runMark, shot, signInByApi, signInByScreen } from "../../utils/release";

/**
 * The release path on a real backend: one teacher, one class, one video lesson, one exam. The tests
 * build on each other, and every record carries the run's mark, so a run never reads another's data.
 */
test.describe.configure({ mode: "serial" });
test.skip(!REAL_BACKEND || !RELEASE_CONFIGURED, "Needs a real backend and the accounts in the environment.");

type Created = { id: string };

/** Console errors of the two screens, over the whole path. */
const consoleErrors: string[] = [];
let teacher: Page;
let learner: Page;
const classmates: Page[] = [];
let mark: string;
let className: string;
let classId: string;

test.beforeAll(async ({ browser }, testInfo) => {
  mark = runMark();
  className = `Release class ${mark}`;
  const { baseURL, viewport, hasTouch } = testInfo.project.use;
  const open = async () => (await browser.newContext({ baseURL, viewport, hasTouch })).newPage();
  teacher = await open();
  learner = await open();
  watchErrors(teacher, consoleErrors);
  watchErrors(learner, consoleErrors);
});

test.afterAll(async () => {
  for (const page of [teacher, learner, ...classmates]) await page?.context().close();
});

/** The first entry of a list that has one; an empty list is a failed run. */
function firstOf<T>(items: T[]): T {
  const [item] = items;
  if (item === undefined) throw new Error("Expected at least one entry.");
  return item;
}

/** The phone project takes its own learner when there is a spare one, to spread the daily limits. */
function accounts(isPhone: boolean): Account[] {
  return isPhone && LEARNERS.length > MINIMUM_LEARNERS
    ? [...LEARNERS.slice(MINIMUM_LEARNERS), ...LEARNERS.slice(0, MINIMUM_LEARNERS)]
    : LEARNERS;
}

const cardFigures = () =>
  api<{ groupTooSmall: boolean; students?: number | null; cardsDue?: number | null }>(
    teacher,
    "GET",
    `/api/video-assignments/card-figures?classId=${classId}`,
  );

const pendingInvites = async () =>
  (
    await api<{ items: { code: string; status: string }[] }>(
      teacher,
      "GET",
      `/api/classes/${classId}/invites?first=20`,
    )
  ).items.filter((item) => item.status === "PENDING");

/** The teacher's button makes the code; each code works once, so none is left over. */
async function newInviteCode() {
  await teacher.getByRole("button", { name: "Create invite code" }).click();
  await expect.poll(async () => (await pendingInvites()).length).toBe(1);
  return firstOf(await pendingInvites()).code;
}

test("the web app talks to the real backend, with no mock @phone", async ({ request }) => {
  await signInByScreen(teacher, TEACHER);
  await signInByScreen(learner, firstOf(accounts(test.info().project.name === "phone-375")));

  const workers = await learner.evaluate(
    async () => (await navigator.serviceWorker.getRegistrations()).length,
  );
  expect(workers, "the in-browser mock registers a service worker").toBe(0);
  const viaWeb = await api<unknown>(learner, "GET", "/api/app-config");
  const direct = await (await request.get(`${BACKEND_ORIGIN}/api/app-config`)).json();
  expect(viaWeb).toEqual(direct);
  await learner.goto("/en/learn");
  await expect(learner.getByRole("heading", { level: 2, name: "To do" })).toBeVisible();
  await shot(learner, test.info(), "01-learner-home");
});

test("the teacher creates a class and students join it by code @phone", async ({ browser }) => {
  const testInfo = test.info();
  await teacher.goto("/en/studio/cohorts");
  await teacher.getByRole("button", { name: "Create new class" }).click();
  const dialog = teacher.getByRole("dialog");
  await dialog.getByRole("textbox", { name: /name/i }).fill(className);
  await shot(teacher, testInfo, "02-teacher-new-class");
  await dialog.getByRole("button", { name: /create/i }).click();
  await expect(dialog).toBeHidden();
  if (!/\/studio\/cohorts\/\d+/.test(teacher.url())) {
    await teacher.getByRole("link", { name: new RegExp(className) }).click();
  }
  await expect(teacher).toHaveURL(/\/studio\/cohorts\/\d+/);
  classId = new URL(teacher.url()).pathname.split("/").pop() ?? "";
  await expect(teacher.getByRole("heading", { level: 1, name: className })).toBeVisible();

  const code = await newInviteCode();
  await expect(teacher.getByText(code)).toBeVisible();
  await shot(teacher, testInfo, "03-teacher-invite-code");

  await learner.goto("/en/learn/classes");
  await learner.getByRole("textbox", { name: "Invite code" }).fill(code);
  await learner.getByRole("button", { name: "Join class" }).click();
  await expect(learner.getByText(className).first()).toBeVisible();
  await shot(learner, testInfo, "04-learner-joined");

  const isPhone = testInfo.project.name === "phone-375";
  const [, ...others] = accounts(isPhone).slice(0, MINIMUM_LEARNERS);
  // No card yet: no figure may be shown.
  expect(await cardFigures()).toMatchObject({ groupTooSmall: true });
  for (const account of others) {
    const page = await signInByApi(browser, testInfo.project.use.baseURL ?? "", account);
    classmates.push(page);
    await api(page, "POST", "/api/class-invites/accept", { code: await newInviteCode() });
  }
});

/** Sentences the teacher writes for the lesson, so every card of the run is its own. */
const cues = () => [
  { startMs: 17_000, endMs: 24_000, text: `Hello Mister Snail, we are lantern${mark} today.` },
  {
    startMs: 44_000,
    endMs: 48_000,
    text: `There is so much meadow${mark} to see, copper${mark} and saddle${mark}.`,
  },
];
const words = () =>
  [
    ["lantern", 0],
    ["meadow", 1],
    ["copper", 1],
    ["saddle", 1],
  ].map(([word, cueIndex], index) => ({
    id: `w${index + 1}`,
    word: `${word}${mark}`,
    meaning: `meaning of ${word}`,
    cueIndex: cueIndex as number,
  }));
let lessonId: string;
let lessonAssignmentId: string;

test("the teacher gives the class a video lesson on a stored transcript @phone", async () => {
  // A transcript the backend already holds: a new video would be fetched from a paid provider.
  const library = await api<{
    items: { videoId: string; transcriptId: string; durationSeconds: number; language: string }[];
  }>(teacher, "GET", "/api/videos/public?size=20");
  const video = library.items.find((item) => item.language === "en" && item.transcriptId);
  if (!video) throw new Error("The backend holds no English transcript to build a lesson on.");
  const content = {
    videoId: video.videoId,
    transcriptId: video.transcriptId,
    language: "en",
    title: `Release lesson ${mark}`,
    durationSeconds: video.durationSeconds,
    cues: cues(),
    keyCueIndexes: [0, 1],
    words: words(),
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
      steps: ["WATCH", "SHADOW"],
    },
    once(),
  );
  lessonId = lesson.id;
  lessonAssignmentId = assignment.id;
});

test("the student watches, says a sentence and saves it with its words @phone", async () => {
  const testInfo = test.info();
  // The player is YouTube's: playing a sentence through takes real time and a network.
  test.setTimeout(120_000);
  await learner.goto(`/en/learn/assignments/video/${lessonAssignmentId}`);
  await expect(learner.getByRole("heading", { level: 1, name: `Release lesson ${mark}` })).toBeVisible();
  await shot(learner, testInfo, "05-lesson-watch");

  const watch = learner.getByRole("button", { name: /^Watch \d+\/2/ });
  await learner.getByRole("button", { name: "Watch this part" }).click();
  // Ticked by the player itself as each sentence goes by.
  await expect(watch).toHaveAccessibleName(/Watch [12]\/2|Watch done|Watch.*2\/2/, { timeout: 45_000 });
  await shot(learner, testInfo, "06-lesson-watched");

  await learner.getByRole("button", { name: /^Say along/ }).click();
  await expect(learner.getByRole("button", { name: "Hear the original" })).toBeVisible();
  await shot(learner, testInfo, "07-lesson-say-along");
  await learner.getByRole("button", { name: "Say it without recording" }).click();
  // "Hard" keeps the sentence: it comes back as a sentence card.
  await learner.getByRole("button", { name: /^Hard/ }).click();
  await expect(learner.getByRole("button", { name: /^Say along 1\/2/ })).toBeVisible();

  await learner.getByRole("button", { name: /^Words/ }).click();
  for (const { word, meaning } of words()) {
    const row = learner.getByRole("listitem").filter({ hasText: `${word} · ${meaning}` });
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByRole("button", { name: "Saved" })).toBeVisible();
  }
  await shot(learner, testInfo, "08-lesson-words-saved");
});

test("the saved words are found in the vocabulary list @phone", async () => {
  await learner.goto("/en/learn/review/words?view=list");
  await learner.getByRole("searchbox", { name: "Search" }).fill(mark);
  for (const { word } of words())
    await expect(learner.getByText(word).filter({ visible: true }).first()).toBeVisible();
  await shot(learner, test.info(), "09-vocabulary-search");
});

const RATINGS = ["Again", "Hard", "Good", "Easy"] as const;

test("review rates this run's cards Again, Hard, Good and Easy @phone", async () => {
  const testInfo = test.info();
  // The lesson's own deck holds only the words saved above; "new" cards stay open past the daily limit.
  await learner.goto(`/en/learn/review/session?deck=lesson-${lessonId}&more=new`);
  const reveal = learner.getByRole("button", { name: /^Show answer/ });
  const rating = (name: string) => learner.getByRole("button", { name: new RegExp(`^${name}`) });
  let intervals: string[] = [];
  for (const [index, name] of RATINGS.entries()) {
    await expect(reveal).toBeVisible();
    if (index === 0) await shot(learner, testInfo, "10-review-question");
    await reveal.click();
    await expect(rating(name)).toBeEnabled();
    // A deck that is done hands on to the rest of the day: never answer a card this run did not make.
    await expect(learner.getByRole("main").getByText(mark).filter({ visible: true }).first()).toBeVisible();
    if (index === 0) {
      intervals = await Promise.all(RATINGS.map((other) => rating(other).innerText()));
      await shot(learner, testInfo, "11-review-answer");
    }
    const answered = learner.waitForResponse(
      (response) => response.url().endsWith("/api/review/answers") && response.request().method() === "POST",
    );
    await rating(name).click();
    expect((await answered).ok(), `the ${name} answer is saved`).toBe(true);
    await expect(rating(name)).toBeHidden();
  }
  const shown = intervals.map((text) => text.replace(/\s+/g, " ").trim());
  console.log(`[release] intervals Again/Hard/Good/Easy: ${shown.join(" | ")}`);
  testInfo.annotations.push({ type: "intervals", description: shown.join(" | ") });
  // Each button ends with the wait it would give ("... in 5 minutes"); four ratings, four waits.
  const waits = shown.map((text) => / in (.+)$/.exec(text)?.[1]);
  expect(new Set(waits).size, `waits: ${waits.join(", ")}`).toBe(RATINGS.length);
});

/** The word card's link back to the second the word was saved from. */
async function openSourceOfWord() {
  await learner.goto("/en/learn/review/words?view=list");
  await learner.getByRole("searchbox", { name: "Search" }).fill(mark);
  await learner
    .getByRole("link", { name: `meadow${mark}` })
    .filter({ visible: true })
    .first()
    .click();
  const link = learner
    .getByRole("link", { name: /in the video|video lesson/i })
    .filter({ visible: true })
    .first();
  await expect(link).toBeVisible();
  return link;
}

test("a card links back to the second of its sentence @phone", async () => {
  const link = await openSourceOfWord();
  await expect(link).toHaveAttribute("href", /[?&]t=44\b/);
  await shot(learner, test.info(), "12-card-detail");
});

test("the card's link plays the video at that sentence @phone", async () => {
  // The player is YouTube's: playing takes real time and a network.
  test.setTimeout(90_000);
  const link = await openSourceOfWord();
  // It opens beside the card, so the review is not lost.
  const [video] = await Promise.all([learner.waitForEvent("popup"), link.click()]);
  await expect(video).toHaveURL(/\/video\/[^/?]+\?.*\bt=44\b/);
  await expect(video.locator("iframe")).toBeVisible();
  // The clock of the control bar (the other times on the screen are not spans in mono digits): the
  // player lands on the sentence and runs on from there.
  const clock = video
    .getByRole("main")
    .locator("span.font-mono")
    .filter({ hasText: /^\d+:\d{2}$/ })
    .first();
  await expect(clock).toHaveText(/^0:4[4-7]$/, { timeout: 30_000 });
  await expect(clock).toHaveText(/^0:(4[89]|5\d)$/, { timeout: 30_000 });
  await shot(video, test.info(), "13-jump-back");
  await video.close();
});

let roundId: string;
let questionSetId: string;
const examName = () => `Release exam ${mark}`;
const RIGHT_PROMPT = () => `Which word names a light? ${mark}`;
const WRONG_PROMPT = () => `Which word names a field of grass? ${mark}`;
const choice = (prompt: string, right: string, wrong: string) => ({
  points: 5,
  question: {
    type: "SINGLE_CHOICE",
    prompt,
    language: "en",
    content: {
      options: [
        { id: "option-1", text: right },
        { id: "option-2", text: wrong },
      ],
    },
    answerKey: { correctOptionIds: ["option-1"] },
  },
});

test("the teacher gives the class an exam on an item set @phone", async () => {
  const set = await api<Created>(
    teacher,
    "POST",
    "/api/question-sets",
    {
      title: `Release item set ${mark}`,
      sections: [
        {
          title: `Part ${mark}`,
          items: [choice(RIGHT_PROMPT(), "lantern", "saddle"), choice(WRONG_PROMPT(), "meadow", "copper")],
        },
      ],
    },
    once(),
  );
  const round = await api<Created>(
    teacher,
    "POST",
    "/api/exam-rounds",
    {
      questionSetId: set.id,
      draft: false,
      settings: {
        audience: "CLASSES",
        classIds: [classId],
        mode: "EXAM",
        name: examName(),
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
  questionSetId = set.id;
  roundId = round.id;
});

test("the student takes the exam and gets one question wrong @phone", async () => {
  const testInfo = test.info();
  await learner.goto(`/en/learn/assignments/${roundId}`);
  await expect(learner.getByRole("heading", { name: examName() })).toBeVisible();
  await shot(learner, testInfo, "14-exam-brief");
  await learner
    .getByRole("link", { name: /start/i })
    .or(learner.getByRole("button", { name: /start/i }))
    .first()
    .click();
  await expect(learner.getByText(RIGHT_PROMPT())).toBeVisible();
  await shot(learner, testInfo, "15-exam-paper");

  for (const answer of ["lantern", "copper"]) {
    const saved = learner.waitForResponse(
      (response) => /\/api\/me\/attempts\/[^/]+\/answers/.test(response.url()) && response.ok(),
    );
    await learner.getByRole("radio", { name: new RegExp(answer) }).check();
    await saved;
  }
  await expect(learner.getByText("2/2 answered")).toBeVisible();
  await learner.getByRole("button", { name: "Hand in" }).filter({ visible: true }).first().click();
  const confirm = learner.getByRole("alertdialog").or(learner.getByRole("dialog"));
  await shot(learner, testInfo, "16-exam-confirm");
  await confirm.getByRole("button", { name: "Hand in" }).click();
  await expect(learner).toHaveURL(/handed-in|results/);
  await shot(learner, testInfo, "17-exam-handed-in");
});

test("the mistake stays out of the notebook until the answers are released @phone", async () => {
  await learner.goto("/en/learn/mistakes");
  await expect(learner.getByRole("heading", { level: 1, name: "Mistakes" })).toBeVisible();
  await expect(learner.getByText("Loading")).toHaveCount(0);
  await expect(learner.getByText(WRONG_PROMPT())).toHaveCount(0);
});

test("the teacher publishes the result and sees the score @phone", async () => {
  const testInfo = test.info();
  await teacher.goto(`/en/studio/assessment-sessions/${roundId}`);
  await expect(teacher.getByRole("heading", { level: 1, name: examName() })).toBeVisible();
  await expect(
    teacher.getByRole("listitem").filter({ hasText: /Marked, not published\s*5\/10/ }),
  ).toBeVisible();
  await shot(teacher, testInfo, "18-teacher-results-before");
  await teacher.getByRole("button", { name: "Release results (1)" }).click();
  const confirm = teacher.getByRole("alertdialog").or(teacher.getByRole("dialog"));
  await shot(teacher, testInfo, "19-teacher-publish-confirm");
  await confirm.getByRole("button", { name: /publish|release/i }).click();
  await expect(confirm).toBeHidden();
  await shot(teacher, testInfo, "20-teacher-results-published");

  // Published but still open: the student has the score and not yet the answer key.
  await learner.goto("/en/learn/results");
  await learner.getByRole("link", { name: new RegExp(examName()) }).click();
  await expect(learner.getByRole("main")).toContainText(WRONG_PROMPT());
  await expect(learner.getByText("Correct answer", { exact: true })).toHaveCount(0);
  await shot(learner, testInfo, "20b-learner-result-before-close");

  // An exam holds its answers until it is closed, so closing is what opens them to the class.
  await teacher.getByRole("button", { name: "Close", exact: true }).click();
  const reason = confirm.getByRole("textbox");
  if (await reason.count()) await reason.fill("Release run finished");
  await shot(teacher, testInfo, "21-teacher-close-confirm");
  await confirm
    .getByRole("button", { name: /^Close/ })
    .last()
    .click();
  await expect(confirm).toBeHidden();
});

test("the student sees the result and the mistake in the notebook @phone", async () => {
  const testInfo = test.info();
  await learner.goto("/en/learn/results");
  await learner.getByRole("link", { name: new RegExp(examName()) }).click();
  await expect(learner.getByRole("main")).toContainText(WRONG_PROMPT());
  await shot(learner, testInfo, "22-learner-result");
  await learner.goto("/en/learn/mistakes");
  await expect(learner.getByText(WRONG_PROMPT()).filter({ visible: true }).first()).toBeVisible();
  await expect(learner.getByText(RIGHT_PROMPT())).toHaveCount(0);
  await shot(learner, testInfo, "23-mistake-notebook");
});

test("the teacher sees only totals of the class's cards @phone", async () => {
  const testInfo = test.info();
  // Only the first student has cards so far: two more save a word, one at a time.
  for (const [index, classmate] of classmates.entries()) {
    expect(await cardFigures()).toMatchObject({ groupTooSmall: true });
    await api(classmate, "PUT", `/api/me/video-assignments/${lessonAssignmentId}/words/w${index + 1}`);
  }
  const figures = await cardFigures();
  expect(figures).toMatchObject({ groupTooSmall: false, students: MINIMUM_LEARNERS });
  // Totals and nothing else: no name, no card, no single student's rating.
  expect(Object.keys(figures).sort()).toEqual(
    ["activeStudents", "cardsDue", "groupTooSmall", "minimumStudents", "retention", "students"].filter(
      (key) => key in figures,
    ),
  );
  await teacher.goto(`/en/studio/cohorts/${classId}`);
  const cards = teacher
    .locator("section")
    .filter({ has: teacher.getByRole("heading", { name: "Class flashcards" }) });
  await expect(cards.last()).toContainText(`Total for ${MINIMUM_LEARNERS} students`);
  await expect(cards.last()).not.toContainText(mark);
  await shot(teacher, testInfo, "24-teacher-class-card-totals");
});

test("self-study video opens from the video menu @phone", async () => {
  await learner.goto("/en/learn");
  // Below the sidebar's width the same entries sit in a drawer.
  if (test.info().project.name === "phone-375")
    await learner.getByRole("button", { name: "Menu", exact: true }).click();
  // The entry sits in the "Self-study" group, which starts folded away from its own pages.
  const group = learner.getByRole("button", { name: "Self-study" }).filter({ visible: true }).first();
  await group.click();
  await expect(group).toHaveAttribute("aria-expanded", "true");
  await learner.getByRole("link", { name: "Video study" }).filter({ visible: true }).first().click();
  await expect(learner).toHaveURL(/\/en\/video$/);
  await expect(learner.getByRole("main").getByRole("heading").first()).toBeVisible();
  await expect(learner.getByRole("heading", { name: "Video study is not available" })).toHaveCount(0);
  await shot(learner, test.info(), "25-video-study");
});

type ItemSet = { revision: number };

test("a later version of the exam's item set leaves the handed-in paper as it was @phone", async () => {
  const testInfo = test.info();
  const edited = `Which word was rewritten afterwards? ${mark}`;
  const set = await api<ItemSet>(teacher, "GET", `/api/question-sets/${questionSetId}`);
  const saved = await api<ItemSet>(
    teacher,
    "PUT",
    `/api/question-sets/${questionSetId}/content`,
    {
      title: `Release item set ${mark}`,
      sections: [
        {
          title: `Part ${mark}`,
          items: [choice(RIGHT_PROMPT(), "lantern", "saddle"), choice(edited, "copper", "meadow")],
        },
      ],
    },
    { "If-Match": `"${set.revision}"` },
  );
  expect(saved.revision).toBeGreaterThan(set.revision);

  await learner.goto("/en/learn/results");
  await learner.getByRole("link", { name: new RegExp(examName()) }).click();
  await expect(learner.getByRole("main")).toContainText(WRONG_PROMPT());
  await expect(learner.getByRole("main")).not.toContainText(edited);
  await shot(learner, testInfo, "26-result-after-new-version");
  await teacher.goto(`/en/studio/assessment-sessions/${roundId}`);
  await expect(teacher.getByRole("main")).toContainText("5/10");
});

test("another teacher gets nothing of the class @phone", async ({ browser }) => {
  test.skip(!ADMINISTRATOR.password, "No second teaching account in the environment.");
  const testInfo = test.info();
  const { baseURL, viewport, hasTouch } = testInfo.project.use;
  // By the screen: the pages also need what the sign-in form leaves in the browser.
  const other = await (await browser.newContext({ baseURL, viewport, hasTouch })).newPage();
  await signInByScreen(other, ADMINISTRATOR);
  classmates.push(other);
  const me = await api<{ permissions: string[] }>(other, "GET", "/api/auth/me");
  expect(me.permissions, "the second account teaches").toContain(PERMISSIONS.TEACH);
  for (const url of [
    `/api/classes/${classId}`,
    `/api/classes/${classId}/invites?first=20`,
    `/api/video-assignments/card-figures?classId=${classId}`,
    `/api/exam-rounds/${roundId}`,
  ])
    expect.soft((await other.request.get(url)).status(), url).toBe(404);
  await other.goto(`/en/studio/cohorts/${classId}`);
  await expect(other.getByRole("main").last()).toContainText(/doesn.t exist or isn.t yours/);
  await expect(other.locator("body")).not.toContainText(className);
  await shot(other, testInfo, "27-other-teacher-class");
});

test("no screen of the path logged an error @phone", () => {
  expect(consoleErrors).toEqual([]);
});
