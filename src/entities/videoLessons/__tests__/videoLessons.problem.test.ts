import { expect, it } from "vitest";
import { ApiError } from "@/shared/api/apiError";
import { VIDEO_LESSON_ERROR_CODES as CODES } from "../videoLessons.constants";
import { alreadyGivenOf } from "../videoLessons.problem";

const conflict = (code: string, extra: object) =>
  new ApiError("refused", 409, { code, ...extra } as ApiError["body"]);

it("takes the classes and due date only from the refusal to give twice", () => {
  const extra = { classNames: ["Sample class", 7, null], dueAt: "2026-01-02T03:04:05Z" };
  expect(alreadyGivenOf(conflict(CODES.ALREADY_GIVEN, extra))).toEqual({
    classNames: ["Sample class"],
    dueAt: extra.dueAt,
  });
  expect(alreadyGivenOf(conflict(CODES.VERSION_MISMATCH, extra))).toBeUndefined();
  expect(alreadyGivenOf(new Error("offline"))).toBeUndefined();
});

it("survives a refusal that names nothing", () => {
  expect(alreadyGivenOf(conflict(CODES.ALREADY_GIVEN, {}))).toEqual({ classNames: [], dueAt: undefined });
});
