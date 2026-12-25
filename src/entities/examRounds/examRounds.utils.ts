import { ASSIGNMENT_STATUS } from "./examRounds.constants";
import type { AssignmentItem, Seat } from "./examRounds.types";

/** Tells the seats of one round apart; an account and a guest may carry the same number. */
export const seatKeyOf = ({ studentId, guestId }: Seat) =>
  guestId ? `guest:${guestId}` : `student:${studentId ?? ""}`;

export const isOver = (item: AssignmentItem) =>
  item.status === ASSIGNMENT_STATUS.MISSED || item.status === ASSIGNMENT_STATUS.HANDED_IN;

/**
 * When it closed, or else when it will. A teacher who closes early leaves the planned time in the
 * future, so a missed item says when it really stopped and never a planned time still ahead. A
 * handed-in item may sit on a round that is still open, so its planned closing stays true.
 */
export function closingTimeOf(item: AssignmentItem, now: number = Date.now()): string | undefined {
  if (item.closedAt) return item.closedAt;
  const missed = item.status === ASSIGNMENT_STATUS.MISSED;
  if (!item.closesAt || (missed && Date.parse(item.closesAt) > now)) return undefined;
  return item.closesAt;
}

/** Handed in once already, and the round still lets the student take it again. */
export const canTakeAgain = (item: AssignmentItem) =>
  item.status === ASSIGNMENT_STATUS.TO_DO && Boolean(item.lastHandedInAttemptId);
