import { ASSIGNMENT_STATUS } from "./examRounds.constants";
import type { AssignmentItem } from "./examRounds.types";

export const isOver = (item: AssignmentItem) =>
  item.status === ASSIGNMENT_STATUS.MISSED || item.status === ASSIGNMENT_STATUS.HANDED_IN;

/**
 * When it closed, or else when it will. A teacher who closes early leaves the planned time in the
 * future, so a closed item says when it really stopped and never a planned time still ahead.
 */
export function closingTimeOf(item: AssignmentItem, now: number = Date.now()): string | undefined {
  if (item.closedAt) return item.closedAt;
  if (!item.closesAt || (isOver(item) && Date.parse(item.closesAt) > now)) return undefined;
  return item.closesAt;
}
