import { describe, expect, it } from "vitest";
import type { ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import type { MyVideoAssignmentDto } from "../videoLessons.types";
import {
  progressWith,
  ratedWork,
  toAnswerBody,
  watchedWork,
  wordWork,
  writtenWork,
  type LessonWork,
} from "../videoLessons.work";

const assignment = {
  id: "assignment-1",
  progress: {
    sentences: [
      {
        cueIndex: 1,
        watched: true,
        shadowTries: 2,
        selfRating: "HARD",
        dictationTries: 1,
        dictationBest: 70,
      },
    ],
    savedWordIds: ["w1"],
  },
} as unknown as MyVideoAssignmentDto;

const result = (typed: string, score?: number) =>
  ({ typed: [typed], correctCount: 1, totalCount: 2, score }) as unknown as ExerciseResult;
const written = (typed: string, score?: number) =>
  writtenWork(1, result(typed, score)) as Extract<LessonWork, { kind: "written" }>;

describe("progressWith", () => {
  const over = (...pending: LessonWork[]) => progressWith(assignment, "student-1", pending);

  it("counts pending tries on top of the server's and never lowers the best score", () => {
    const progress = over(ratedWork(1, "good"), written("a", 40));
    expect(progress.spoken["1"]).toEqual({ rating: "good", tries: 3 });
    expect(progress.written["1"]).toEqual({ best: 70, tries: 2 });
    expect(over(written("a", 90)).written["1"]?.best).toBe(90);
  });

  it("adds a watched sentence once", () => {
    expect(over(watchedWork(1), watchedWork(2), watchedWork(2)).watchedCueIndexes).toEqual([1, 2]);
  });

  it("applies word toggles in the order they were made", () => {
    expect(over(wordWork("w1", false), wordWork("w2", true)).savedWordIds).toEqual(["w2"]);
    expect(over(wordWork("w2", true), wordWork("w2", false)).savedWordIds).toEqual(["w1"]);
    expect(over(wordWork("w1", true)).savedWordIds).toEqual(["w1"]);
  });
});

it("records no work when nothing was typed", () => {
  expect(writtenWork(0, result("   ", 0))).toBeUndefined();
  expect(writtenWork(0, { typed: [] } as unknown as ExerciseResult)).toBeUndefined();
});

it("sends the work's own id so a resend is counted once", () => {
  const rated = ratedWork(1, "ok") as Extract<LessonWork, { kind: "rated" }>;
  expect(toAnswerBody(rated)).toEqual({ clientAnswerId: rated.id, kind: "SHADOWING", selfRating: "OK" });
  const work = written("  hello ");
  expect(toAnswerBody(work)).toEqual({
    clientAnswerId: work.id,
    kind: "DICTATION",
    typed: "hello",
    correctCount: 1,
    totalCount: 2,
    score: 0,
  });
  expect(written("hello").id).not.toBe(work.id);
});
