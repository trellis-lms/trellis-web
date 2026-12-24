import { describe, expect, it } from "vitest";
import { startOfNextDay } from "@/shared/lib/wallClock";
import { toGradebookQuery, toGradebookRow } from "../gradebook.mappers";
import type { GradebookRowDto } from "../gradebook.types";

describe("toGradebookQuery", () => {
  it("sends only the filters that are set and keeps a score of zero", () => {
    expect(toGradebookQuery({ q: "  ", status: "toMark", min: 0 })).toEqual({
      status: "TO_MARK",
      minScore: 0,
    });
  });

  it("includes the whole last day", () => {
    expect(toGradebookQuery({ to: "2026-12-20" })).toEqual({ handedInTo: startOfNextDay("2026-12-20") });
  });
});

describe("toGradebookRow", () => {
  it("keeps a waiting paper without a score", () => {
    const row = {
      studentId: "1",
      name: "An",
      roundId: "2",
      roundName: "Midterm",
      givenAt: "2026-12-20T02:00:00Z",
      handInStatus: "LATE",
      markingStatus: "TO_MARK",
      maxScore: 10,
      attemptId: "3",
    } as GradebookRowDto;
    expect(toGradebookRow(row)).toMatchObject({
      handIn: "late",
      marking: "toMark",
      score: null,
      scoreOfTen: null,
      paper: { attemptId: "3" },
    });
  });
});
