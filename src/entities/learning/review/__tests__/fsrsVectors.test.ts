import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { REVIEW_RATINGS, REVIEW_STATES } from "../review.constants";
import type { CardSchedule, ReviewRating, ReviewState } from "../review.types";
import { getScheduler, scheduleAnswer } from "../reviewScheduler";

/*
 * The shared FSRS vectors at the pinned backend commit, run through the app's own scheduler. The
 * server's port must give the same answers, so a client that drifted from them would show one
 * interval on a button and apply another on the server.
 */
type WireSchedule = {
  state: keyof typeof REVIEW_STATES;
  dueAt: number;
  lastReviewedAt: number | null;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  learningStep: number;
  scheduledDays: number;
};
type Vectors = {
  cases: {
    name: string;
    start: WireSchedule;
    steps: { rating: keyof typeof REVIEW_RATINGS; at: number; expected: WireSchedule }[];
  }[];
};

const VECTORS_PATH = "contracts/testdata/fsrs-6.json";
const root = resolve(import.meta.dirname, "../../../../..");
const backend = process.env.TRELLIS_BACKEND_DIR ?? resolve(root, "../trellis-backend");
const { schemaRevision } = JSON.parse(readFileSync(resolve(root, "scripts/contracts.json"), "utf8")) as {
  schemaRevision: string;
};
const vectors = JSON.parse(
  execFileSync("git", ["show", `${schemaRevision}:${VECTORS_PATH}`], {
    cwd: backend,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  }),
) as Vectors;

const toSchedule = (wire: WireSchedule): CardSchedule => ({
  state: REVIEW_STATES[wire.state] as ReviewState,
  due: new Date(wire.dueAt).toISOString(),
  lastReviewedAt: wire.lastReviewedAt === null ? null : new Date(wire.lastReviewedAt).toISOString(),
  stability: wire.stability,
  difficulty: wire.difficulty,
  reps: wire.reps,
  lapses: wire.lapses,
  learningStep: wire.learningStep,
  scheduledDays: wire.scheduledDays,
});

describe("the app's scheduler against the shared FSRS vectors", () => {
  it.each(vectors.cases.map((item) => [item.name, item] as const))("%s", async (_name, item) => {
    const scheduler = await getScheduler();
    let schedule = toSchedule(item.start);
    for (const step of item.steps) {
      schedule = scheduleAnswer(
        scheduler,
        schedule,
        REVIEW_RATINGS[step.rating] as ReviewRating,
        new Date(step.at).toISOString(),
      );
      expect(schedule).toEqual(toSchedule(step.expected));
    }
  });
});
