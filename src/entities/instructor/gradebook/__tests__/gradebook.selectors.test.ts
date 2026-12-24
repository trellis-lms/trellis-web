import { describe, expect, it } from "vitest";
import { GRADEBOOK_STATUS as S } from "../gradebook.constants";
import { filterGradebook } from "../gradebook.selectors";
import { gradebookFigures, parseGradebookFilters } from "../gradebook.utils";
import type { GradebookRow } from "../gradebook.types";

const row = (over: Partial<GradebookRow>): GradebookRow => ({
  key: "k",
  studentKey: "s",
  name: "Nguyễn Gia Bảo",
  email: "giabao@example.test",
  classKey: "10a",
  className: "10A",
  roundId: "r1",
  exam: "Giữa kỳ",
  givenAt: "2026-12-01T01:00:00Z",
  dueAt: "2026-12-05T01:00:00Z",
  handIn: S.HANDED_IN,
  handedInAt: "2026-12-04T05:00:00Z",
  marking: S.READY,
  score: 30,
  maximum: 40,
  scoreOfTen: 7.5,
  paper: null,
  ...over,
});
const waiting = row({ key: "w", name: "Lê An", marking: S.TO_MARK, score: null, scoreOfTen: null });
const absent = row({
  key: "a",
  name: "Trần Hà",
  handIn: S.NOT_HANDED_IN,
  handedInAt: null,
  marking: null,
  score: null,
  scoreOfTen: null,
});
const late = row({ key: "l", name: "Đỗ Minh", handIn: S.LATE, scoreOfTen: 4 });
const rows = [row({}), waiting, absent, late];
const names = (filters: Parameters<typeof filterGradebook>[1]) =>
  filterGradebook(rows, filters).map((item) => item.name);

describe("filterGradebook", () => {
  it("finds a name typed without its accents", () => {
    expect(names({ q: "gia bao" })).toEqual(["Nguyễn Gia Bảo"]);
    expect(names({ q: "do minh" })).toEqual(["Đỗ Minh"]);
  });

  it("counts a late paper as handed in", () => {
    expect(names({ status: S.HANDED_IN })).toEqual(["Nguyễn Gia Bảo", "Lê An", "Đỗ Minh"]);
    expect(names({ status: S.LATE })).toEqual(["Đỗ Minh"]);
  });

  it("never treats a paper without a score as zero", () => {
    expect(names({ min: 0 })).toEqual(["Nguyễn Gia Bảo", "Đỗ Minh"]);
    expect(names({ max: 5 })).toEqual(["Đỗ Minh"]);
  });

  it("leaves out students who handed nothing in when a date is set", () => {
    expect(names({ from: "2026-12-04", to: "2026-12-04" })).not.toContain("Trần Hà");
  });

  it("asks for every condition at once", () => {
    expect(names({ q: "minh", status: S.LATE, max: 3 })).toEqual([]);
  });
});

describe("parseGradebookFilters", () => {
  it("leaves out values it does not know", () => {
    const params = new URLSearchParams("status=other&min=-1&max=abc&from=yesterday&q=an");
    expect(parseGradebookFilters(params)).toEqual({ q: "an" });
  });
});

describe("gradebookFigures", () => {
  it("averages only the marked papers", () => {
    expect(gradebookFigures(rows)).toEqual({
      rows: 4,
      handedIn: 3,
      toMark: 1,
      average: 5.75,
      highest: 7.5,
      lowest: 4,
    });
  });
});
