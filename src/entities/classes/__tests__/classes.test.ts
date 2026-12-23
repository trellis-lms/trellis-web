import { describe, expect, it } from "vitest";
import { isClassesMocked, MOCK_DOMAIN } from "@/mocks/domains";
import { CLASS_DESCRIPTION_MAX, CLASS_NAME_MAX } from "../classes.constants";
import { archiveBlockersOf, toClassRequest, validateClassDraft } from "../classes.mappers";

describe("the class form", () => {
  it("refuses a blank name and anything past the backend's limits", () => {
    expect(validateClassDraft({ name: "   ", description: "" })).toEqual({ name: "required" });
    expect(validateClassDraft({ name: "a".repeat(CLASS_NAME_MAX + 1), description: "" })).toEqual({
      name: "tooLong",
    });
    expect(validateClassDraft({ name: "Lớp A", description: "x".repeat(CLASS_DESCRIPTION_MAX + 1) })).toEqual(
      { description: "tooLong" },
    );
  });

  it("counts an emoji as one character, like the backend", () => {
    const name = "🎓".repeat(CLASS_NAME_MAX);

    expect(validateClassDraft({ name, description: "" })).toEqual({});
  });

  it("sends trimmed text and leaves out an empty description", () => {
    expect(toClassRequest({ name: "  Toán 9A ", description: "   " })).toEqual({ name: "Toán 9A" });
    expect(toClassRequest({ name: "Toán", description: " Buổi tối " })).toEqual({
      name: "Toán",
      description: "Buổi tối",
    });
  });
});

describe("archive blockers", () => {
  it("reads the list from the problem body and ignores anything else", () => {
    const blocker = { kind: "EXAM_ROUND", name: "Giữa kỳ", targetId: "4" };

    expect(archiveBlockersOf({ blockers: [blocker] })).toEqual([blocker]);
    expect(archiveBlockersOf({ blockers: "none" })).toEqual([]);
    expect(archiveBlockersOf(undefined)).toEqual([]);
  });
});

describe("the classes mock switch", () => {
  it("stays mocked with a mock sign-in, whose token the backend would refuse", () => {
    expect(isClassesMocked(new Set([MOCK_DOMAIN.AUTH]))).toBe(true);
    expect(isClassesMocked(new Set([MOCK_DOMAIN.CLASSES]))).toBe(true);
    expect(isClassesMocked(new Set())).toBe(false);
  });
});
