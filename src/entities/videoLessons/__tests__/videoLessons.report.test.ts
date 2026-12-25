import { expect, it } from "vitest";
import { dictationMean, toSentenceFigures, toStudentProgress } from "../videoLessons.report";
import type { AssignmentStudentDto } from "../videoLessons.types";

it("averages only the written sentences, counting a zero", () => {
  const figures = toSentenceFigures(
    [0, undefined, 80].map((dictationAverage, cueIndex) => ({
      cueIndex,
      practised: 1,
      hard: 0,
      weak: 0,
      ...(dictationAverage === undefined ? {} : { dictationAverage }),
    })),
  );
  expect(dictationMean(figures)).toBe(40);
  expect(dictationMean([])).toBeUndefined();
});

it("reads one student's sentences under that student", () => {
  const progress = toStudentProgress("assignment-1", {
    student: { studentId: "student-1" },
    savedWordCount: 3,
    sentences: [{ cueIndex: 4, watched: true, shadowTries: 0, dictationTries: 0 }],
  } as unknown as AssignmentStudentDto);
  expect(progress).toMatchObject({
    assignmentId: "assignment-1",
    learnerId: "student-1",
    watchedCueIndexes: [4],
    savedWordIds: [],
  });
});
