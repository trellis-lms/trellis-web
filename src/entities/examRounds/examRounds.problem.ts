import { ApiError } from "@/shared/api/apiError";
import { ROUND_FIELDS, VIOLATION_CODES, type RoundField, type ViolationCode } from "./examRounds.constants";

export type RoundViolation = { field: RoundField; code: ViolationCode | undefined };

const isField = (value: unknown): value is RoundField => ROUND_FIELDS.some((field) => field === value);

const property = (error: unknown, name: string): unknown =>
  ApiError.is(error) ? (error.body as Record<string, unknown> | undefined)?.[name] : undefined;

/** The settings a 422 names, so the screen can point at them in the viewer's own words. */
export function violationsOf(error: unknown): RoundViolation[] {
  const list = property(error, "violations") ?? property(error, "errors");
  if (!Array.isArray(list)) return [];
  return list.flatMap((entry: { field?: unknown; code?: unknown }) =>
    isField(entry.field)
      ? [{ field: entry.field, code: VIOLATION_CODES.find((code) => code === entry.code) }]
      : [],
  );
}

/** The settings a 409 `EXAM_ROUND_LOCKED` says can no longer change. */
export function lockedFieldsOf(error: unknown): RoundField[] {
  const list = property(error, "fields");
  return Array.isArray(list) ? list.filter(isField) : [];
}

/** How many students are still on the paper, from the 409 that asks to confirm closing. */
export function runningOf(error: unknown): number {
  const value = property(error, "running");
  return typeof value === "number" ? value : 0;
}
