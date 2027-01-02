import { describe, expect, it } from "vitest";
import type { MyVideoAssignmentDto } from "../videoLessons.types";
import {
  progressWith,
  ratedWork,
  toAnswerBody,
  watchedWork,
  wordWork,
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

describe("progressWith", () => {
  const over = (...pending: LessonWork[]) => progressWith(assignment, "student-1", pending);

  it("counts pending tries on top of the server's", () => {
    const progress = over(ratedWork(1, "good"));
    expect(progress.spoken["1"]).toEqual({ rating: "good", tries: 3 });
    expect(progress.written["1"]).toEqual({ best: 70, tries: 1 });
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

it("sends the work's own id so a resend is counted once", () => {
  const rated = ratedWork(1, "ok") as Extract<LessonWork, { kind: "rated" }>;
  expect(toAnswerBody(rated)).toEqual({ clientAnswerId: rated.id, kind: "SHADOWING", selfRating: "OK" });
});
