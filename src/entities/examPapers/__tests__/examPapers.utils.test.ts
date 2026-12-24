import { describe, expect, it } from "vitest";
import { POINTS_PROBLEMS } from "../examPapers.constants";
import type { PaperQuestion } from "../examPapers.types";
import { needsReason, parsePoints } from "../examPapers.utils";

const question = (points?: number, feedback?: string) => ({ points, feedback }) as PaperQuestion;

describe("parsePoints", () => {
  it.each([
    ["7,5", 7.5],
    ["7.25", 7.25],
    [" 0 ", 0],
    ["10", 10],
  ])("reads %s", (text, points) => {
    expect(parsePoints(text, 10)).toEqual({ points });
  });

  it.each([
    ["", POINTS_PROBLEMS.EMPTY],
    ["7.125", POINTS_PROBLEMS.FORMAT],
    ["-1", POINTS_PROBLEMS.FORMAT],
    ["10,01", POINTS_PROBLEMS.RANGE],
  ])("refuses %j", (text, problem) => {
    expect(parsePoints(text, 10)).toEqual({ problem });
  });
});

describe("needsReason", () => {
  it("asks for none on a first score or when nothing changes", () => {
    expect(needsReason(question(), 5, "Good")).toBe(false);
    expect(needsReason(question(5, "Good"), 5, " Good ")).toBe(false);
  });

  it("asks when the points or the comment of a scored question change", () => {
    expect(needsReason(question(5), 6, "")).toBe(true);
    expect(needsReason(question(5), 5, "Good")).toBe(true);
  });
});
