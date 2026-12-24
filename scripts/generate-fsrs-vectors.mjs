import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DefaultScheduler, Rating, State } from "ts-fsrs";

/*
 * Writes contracts/testdata/fsrs-6.json in the backend checkout: the answers the server's FSRS port
 * must reproduce exactly. `--check` compares a fresh run with the copy at the pinned backend commit,
 * so a ts-fsrs bump or a parameter change that would split the two sides fails `contracts:check`.
 */
const backend = process.env.TRELLIS_BACKEND_DIR
  ? pathToFileURL(resolve(process.env.TRELLIS_BACKEND_DIR) + "/")
  : new URL("../../trellis-backend/", import.meta.url);
const VECTORS_PATH = "contracts/testdata/fsrs-6.json";
const pkg = JSON.parse(
  await readFile(new URL("../node_modules/ts-fsrs/package.json", import.meta.url), "utf8"),
);

// The same values as FSRS_SETTINGS in src/entities/learning/review/review.constants.ts; the vitest
// case over this file runs the app's own scheduler, so a drift between the two fails there.
const PARAMETERS = {
  version: "FSRS-6",
  desiredRetention: 0.9,
  learningSteps: ["1m", "10m"],
  relearningSteps: ["10m"],
  maximumInterval: 365,
  enableFuzz: false,
  enableShortTerm: true,
};
const SEED = 20261224;
const RANDOM_CASES = 180;
const START = Date.UTC(2026, 0, 5, 1, 30, 0);
const MS_PER_SECOND = 1000;
const MS_PER_DAY = 86_400_000;
const MIN_GAP_MS = 30 * MS_PER_SECOND;
const MAX_GAP_MS = 400 * MS_PER_DAY;

const RATINGS = { AGAIN: Rating.Again, HARD: Rating.Hard, GOOD: Rating.Good, EASY: Rating.Easy };
const RATING_NAMES = Object.keys(RATINGS);
const STATE_NAMES = {
  [State.New]: "NEW",
  [State.Learning]: "LEARNING",
  [State.Review]: "REVIEW",
  [State.Relearning]: "RELEARNING",
};

const scheduler = await DefaultScheduler(PARAMETERS);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = mulberry32(SEED);
const pick = (items) => items[Math.floor(random() * items.length)];
// Gaps spread evenly on a log scale, so seconds, hours and months all occur.
const gap = () =>
  Math.round(Math.exp(Math.log(MIN_GAP_MS) + random() * (Math.log(MAX_GAP_MS) - Math.log(MIN_GAP_MS))));

function toSchedule(card) {
  return {
    state: STATE_NAMES[card.state],
    dueAt: card.dueAt.getTime(),
    lastReviewedAt: card.lastReviewAt ? card.lastReviewAt.getTime() : null,
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    learningStep: card.learningStep,
    scheduledDays: card.scheduledDays,
  };
}

function answer(card, rating, at) {
  return scheduler.review({ card, grade: RATINGS[rating], now: new Date(at) }).card;
}

/** Runs the answers from `card` and records the schedule after each. */
function run(name, card, answers) {
  const start = toSchedule(card);
  const steps = [];
  let current = card;
  for (const { rating, at } of answers) {
    current = answer(current, rating, at);
    steps.push({ rating, at, expected: toSchedule(current) });
  }
  return { name, start, steps };
}

const newCard = (at) => scheduler.newCard({ now: new Date(at) });

/** A card that has been through `ratings`, one answer each `gapMs` after its due time. */
function reached(ratings, gapMs = 0) {
  let card = newCard(START);
  let at = START;
  for (const rating of ratings) {
    at = Math.max(at, card.dueAt.getTime()) + gapMs;
    card = answer(card, rating, at);
  }
  return { card, at };
}

const cases = [];

for (const rating of RATING_NAMES) {
  cases.push(run(`new card, ${rating}`, newCard(START), [{ rating, at: START }]));
}

{
  const steps = [];
  let at = START;
  let card = newCard(START);
  for (const rating of ["GOOD", "GOOD", "GOOD"]) {
    steps.push({ rating, at });
    card = answer(card, rating, at);
    at = card.dueAt.getTime();
  }
  cases.push(run("both learning steps, then graduation", newCard(START), steps));
}

{
  const { card, at } = reached(["GOOD", "GOOD", "GOOD", "GOOD"]);
  const due = card.dueAt.getTime();
  cases.push(
    run("a lapse into relearning, then back", card, [
      { rating: "AGAIN", at: due },
      { rating: "GOOD", at: due + 10 * 60_000 },
    ]),
  );
  cases.push(run("an early review", card, [{ rating: "GOOD", at: Math.round((at + due) / 2) }]));
  cases.push(run("a long overdue card", card, [{ rating: "GOOD", at: due + 200 * MS_PER_DAY }]));
  for (const rating of RATING_NAMES) {
    cases.push(run(`previews of a review card, ${rating}`, card, [{ rating, at: due }]));
  }
}

{
  const { card } = reached(["GOOD"]);
  for (const rating of RATING_NAMES) {
    cases.push(run(`previews of a learning card, ${rating}`, card, [{ rating, at: card.dueAt.getTime() }]));
  }
}

{
  const steps = [];
  let card = newCard(START);
  let at = START;
  for (let index = 0; index < 15; index++) {
    steps.push({ rating: "EASY", at });
    card = answer(card, "EASY", at);
    at = card.dueAt.getTime();
  }
  cases.push(run("easy every time reaches the 365-day cap", newCard(START), steps));
}

for (let index = 0; index < RANDOM_CASES; index++) {
  // Half start new; the other half from a schedule reached by a random history.
  let card = newCard(START);
  let at = START;
  if (random() < 0.5) {
    const prefix = 1 + Math.floor(random() * 6);
    for (let step = 0; step < prefix; step++) {
      at += gap();
      card = answer(card, pick(RATING_NAMES), at);
    }
  }
  const answers = [];
  const length = 1 + Math.floor(random() * 15);
  let replay = card;
  for (let step = 0; step < length; step++) {
    at += gap();
    const rating = pick(RATING_NAMES);
    answers.push({ rating, at });
    replay = answer(replay, rating, at);
  }
  cases.push(run(`random ${index + 1}`, card, answers));
}

const vectors = {
  $comment:
    "Generated by trellis-web scripts/generate-fsrs-vectors.mjs from ts-fsrs " +
    pkg.version +
    ". Do not edit: run `TRELLIS_BACKEND_DIR=<backend checkout> node scripts/generate-fsrs-vectors.mjs`.",
  tsFsrsVersion: pkg.version,
  parameters: PARAMETERS,
  cases,
};
const text = JSON.stringify(vectors, null, 2) + "\n";

if (process.argv.includes("--check")) {
  let pinned;
  const { schemaRevision } = JSON.parse(await readFile(new URL("./contracts.json", import.meta.url), "utf8"));
  try {
    pinned = execFileSync("git", ["show", schemaRevision + ":" + VECTORS_PATH], {
      cwd: backend,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    });
  } catch (cause) {
    throw new Error(
      "Cannot read " + VECTORS_PATH + " at " + schemaRevision + " in " + fileURLToPath(backend),
      {
        cause,
      },
    );
  }
  if (pinned !== text)
    throw new Error("Stale FSRS vectors: the backend copy differs from ts-fsrs " + pkg.version);
} else {
  await writeFile(new URL(VECTORS_PATH, backend), text);
}
