import { describe, expect, it } from "vitest";
import { markOf, shutPartsOf } from "../examAttempts.result";
import type { AttemptResult, ResultQuestion } from "../examAttempts.types";

const question: ResultQuestion = {
  questionRevisionId: "1",
  type: "SINGLE_CHOICE",
  prompt: "Sample question",
  content: {},
  maxPoints: 1,
  points: 1,
  response: { optionIds: ["a"] },
  answerKey: { correctOptionIds: ["a"] },
};
const result: AttemptResult = {
  attemptId: "1",
  roundId: "2",
  name: "Sample round",
  title: "Sample exam",
  handedInAt: "2026-01-02T03:04:05Z",
  handInKind: "STUDENT",
  status: "RELEASED",
  score: 1,
  maxScore: 1,
  sections: [{ title: "", questions: [question] }],
};

describe("how a question went", () => {
  it.each([
    ["right", question],
    ["partly", { ...question, points: 0.25 }],
    ["wrong", { ...question, points: 0 }],
    ["unanswered", { ...question, points: 0, response: {} }],
    // The student's answers are shut: nothing says the question was skipped.
    ["wrong", { ...question, points: 0, response: undefined }],
    [undefined, { ...question, points: undefined }],
  ] as [string | undefined, ResultQuestion][])("%s", (mark, item) => {
    expect(markOf(item)).toBe(mark);
  });

  it("counts an answer of false as an answer", () => {
    expect(markOf({ ...question, type: "TRUE_FALSE", points: 0, response: { value: false } })).toBe("wrong");
  });
});

describe("the parts a result does not open", () => {
  it("names none when everything is there", () => {
    expect(shutPartsOf(result)).toEqual([]);
  });

  it("names the score, the answers given and the key when they are missing", () => {
    const { answerKey: _key, response: _response, ...bare } = question;
    const { score: _score, ...shut } = { ...result, sections: [{ title: "", questions: [bare] }] };
    expect(shutPartsOf(shut)).toEqual(["score", "responses", "answers"]);
  });

  it("does not call the key shut when only some questions hide it", () => {
    const { answerKey: _key, ...hidden } = question;
    const sections = [{ title: "", questions: [question, { ...hidden, questionRevisionId: "2" }] }];
    expect(shutPartsOf({ ...result, sections })).toEqual([]);
  });
});
