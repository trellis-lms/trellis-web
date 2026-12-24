import { ASSIGNMENT_STATUS } from "./examRounds.constants";
import type { AssignmentItem } from "./examRounds.types";

export const isOver = (item: AssignmentItem) =>
  item.status === ASSIGNMENT_STATUS.MISSED || item.status === ASSIGNMENT_STATUS.HANDED_IN;

/**
 * The closing time, unless it says nothing true: a teacher who closes early leaves the planned time
 * in the future, and the student view does not carry when it really closed.
 */
export function closingTimeOf(item: AssignmentItem, now: number = Date.now()): string | undefined {
  if (!item.closesAt || (isOver(item) && Date.parse(item.closesAt) > now)) return undefined;
  return item.closesAt;
}
