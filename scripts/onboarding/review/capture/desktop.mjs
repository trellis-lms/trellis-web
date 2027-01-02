/**
 * Every screen of the review film, into the given directory: `node desktop.mjs <pictures dir>`. A Vietnamese
 * sample student writes the set, practises it and reads what is left. Run on a fresh database.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { WEB, open } from "../../learn/capture/stage.mjs";
import { sql } from "../../learn/capture/story.mjs";
import { TITLE_FRAMES } from "../timeline.js";
import { ANSWERS, BLOCKS, PROMPTS, TITLE, WRONG } from "../questions.mjs";

const OUT = process.argv[2];
const STUDENT = "minhanh@example.test";
/** The questions the student does not know yet, by position. */
const MISSED = new Set([1, 8]);
mkdirSync(OUT, { recursive: true });

const { browser, page } = await open({
  email: STUDENT,
  lang: "vi",
  locale: "vi-VN",
  timezoneId: "Asia/Ho_Chi_Minh",
});
const points = {};

async function shot(name, pause = 900) {
  await page.waitForTimeout(pause);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: join(OUT, `${name}.png`), animations: "disabled", caret: "hide" });
}

/** Remembers where a control is, for the film's pointer, then clicks it. */
async function press(name, locator) {
  await locator.waitFor();
  const box = await locator.boundingBox();
  points[name] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  await locator.click();
}

const button = (name) => page.getByRole("button", { name }).first();
const mode = (name) => page.getByText(name, { exact: true }).first();

async function visit(path) {
  await page.goto(`${WEB}/vi${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
}

/** Rates the card on screen, waiting for the practice to be kept. */
async function rate(isKnown) {
  const kept = page.waitForResponse((r) => r.url().includes("/runs") && r.request().method() === "POST");
  await button(isKnown ? /^Đã nhớ$/ : /^Chưa nhớ$/).click();
  await kept;
  await page.waitForTimeout(350);
}
const flip = () => button(/^Xem đáp án$/).click();

const LEARNER = `(select l.id from video_learner l join users u on u.id = l.user_id where u.email = '${STUDENT}')`;

/** A week of study behind today. Today's day is written a moment after the practice itself. */
async function weekOfStudy() {
  for (let i = 0; i < 60; i++) {
    if (sql(`select count(*) from practice_study_day where learner_id = ${LEARNER};`) !== "0") break;
    await page.waitForTimeout(1000);
  }
  sql(`insert into practice_study_day(id, learner_id, study_date)
    select nextval(pg_get_serial_sequence('practice_study_day', 'id')), ${LEARNER},
      (now() at time zone 'Asia/Ho_Chi_Minh')::date - d
    from generate_series(1, 6) d on conflict do nothing;
    update video_learner set current_streak = 7, longest_streak = 7 where id = ${LEARNER};`);
}

// Guides would cover the screens.
await visit("/learn");
for (const key of ["welcome", "start", "tour", "review"])
  await page.evaluate(
    async (path) =>
      fetch(path, {
        method: "PUT",
        headers: { "content-type": "application/json", "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify({ enabled: false }),
      }),
    `/api/me/guides/STUDENT/${key}`,
  );

// An empty list, then a new set with its name typed and the questions pasted one by one.
await visit("/learn/practice");
// The list plays this very film for a student with no set; the film leaves that out of itself.
await page.locator("video").waitFor();
await page.locator("video").evaluate((video) => video.parentElement.parentElement.remove());
await shot("library");
await press("create", page.getByRole("link", { name: /Soạn bài ôn đầu tiên/ }));
await page.waitForURL(/practice\/new/);
const title = page.getByPlaceholder("Bài ôn chưa đặt tên");
await title.waitFor();
for (let i = 0; i <= TITLE_FRAMES; i++) {
  await title.fill(TITLE.slice(0, Math.round((TITLE.length * i) / TITLE_FRAMES)));
  if (i === 0) await page.waitForTimeout(900);
  await shot(`title${i}`, 60);
}
const editor = page.locator("textarea").first();
const scrollAll = (toEnd) =>
  page.evaluate((end) => {
    for (const element of document.querySelectorAll("*"))
      if (element.scrollHeight > element.clientHeight + 4) element.scrollTop = end ? element.scrollHeight : 0;
  }, toEnd);
await shot("paste0");
for (let i = 1; i <= BLOCKS.length; i++) {
  await editor.fill(`${BLOCKS.slice(0, i).join("\n")}\n`);
  await page.waitForTimeout(350);
  await scrollAll(true);
  await shot(`paste${i}`, 350);
}
await editor.evaluate((box) => box.blur());
await scrollAll(false);
await shot("pasted");
await press("save", button(/^Lưu bài$/));
await page.waitForURL((url) => /practice\/(?!new)[^/]+$/.test(url.pathname));
const setPath = new URL(page.url()).pathname.replace(/^\/vi/, "");
await shot("saved", 700);

// Flip cards: two are not known.
await visit(setPath);
await mode("Flashcard").click();
await shot("card1", 1200);
await press("flip", button(/^Xem đáp án$/));
await shot("card1-back", 1000);
await press("known", button(/^Đã nhớ$/));
await shot("card2", 1200);
await press("flipMissed", button(/^Xem đáp án$/));
await shot("card2-back", 1000);
await press("missed", button(/^Chưa nhớ$/));
await page.waitForTimeout(600);
for (let i = 2; i < BLOCKS.length; i++) {
  await flip();
  await rate(!MISSED.has(i));
}
await shot("card-done", 5000);
await weekOfStudy();

// The 60-second race: one wrong tap, everything else right.
await mode("Trò chơi").click();
await button(/Chạy đua 60 giây/).click();
await shot("race-ready", 2000);
await press("start", button(/Bắt đầu nào/));

/** The question on screen, once it is a new one. */
async function question(previous) {
  for (let i = 0; i < 100; i++) {
    const text = await page.locator("main").innerText();
    const prompt = PROMPTS.find((item) => text.includes(item));
    if (prompt && prompt !== previous) return prompt;
    await page.waitForTimeout(100);
  }
  return null;
}
const choice = (text) => page.locator("main button").filter({ hasText: text }).first();
let prompt = await question();
await shot("race-q1", 600);
await press("right", choice(ANSWERS.get(prompt)));
await shot("race-right", 100);
prompt = await question(prompt);
await shot("race-q2", 600);
await press("wrong", choice(WRONG.get(prompt)));
await shot("race-wrong", 100);
for (let i = 0; i < 60; i++) {
  prompt = await question(prompt);
  if (!prompt || i >= 9) break;
  await choice(ANSWERS.get(prompt)).click();
}
await button(/Chơi thêm ván nữa/).waitFor({ timeout: 90_000 });
await shot("race-done", 2500);

// What the practice left: the ring, the map and the questions missed.
await button(/Tất cả trò chơi/).click();
await shot("progress", 6000);
await press("again", button(/Ôn 2 câu chưa thuộc/));
await shot("again", 1500);

await visit("/learn/mistakes");
await shot("mistakes", 1500);
await press("answer", button(/Xem đáp án/));
await shot("mistakes-answer", 900);

// The memory boxes: what is forgotten stays in the first box.
await visit(setPath);
await mode("Trò chơi").click();
await button(/Hộp trí nhớ/).click();
await button(/^Ôn 10 thẻ$/).click();
for (let i = 0; i < BLOCKS.length; i++) {
  await flip();
  await rate(!MISSED.has(i));
}
await shot("boxes", 5000);

await visit("/learn/practice");
await shot("list", 1500);

writeFileSync(join(OUT, "points.json"), JSON.stringify(points));
await browser.close();
