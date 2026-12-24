import { describe, expect, it } from "vitest";
import { ASSIGNMENT_STATUS } from "../examRounds.constants";
import type { AssignmentItem } from "../examRounds.types";
import { canTakeAgain } from "../examRounds.utils";

const itemOf = (status: AssignmentItem["status"], lastHandedInAttemptId?: string) =>
  ({ status, lastHandedInAttemptId }) as AssignmentItem;

describe("canTakeAgain", () => {
  it.each([
    [ASSIGNMENT_STATUS.TO_DO, "attempt-1", true],
    [ASSIGNMENT_STATUS.TO_DO, undefined, false],
    [ASSIGNMENT_STATUS.HANDED_IN, "attempt-1", false],
  ])("for %s with last attempt %s is %s", (status, attemptId, expected) => {
    expect(canTakeAgain(itemOf(status, attemptId))).toBe(expected);
  });
});
