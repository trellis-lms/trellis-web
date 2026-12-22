import type { ConversationKind } from "@/entities/messaging/messaging.types";
import type { InboxKind } from "./inbox.constants";

/**
 * One notification. Items are derived from the chain data (a join, a hand-in, an opened round, a
 * released result), so the inbox can never disagree with the screens; only reading is stored.
 */
export type InboxItem = {
  /** Stable across renders: kind plus the object it is about. */
  id: string;
  kind: InboxKind;
  at: string;
  href: string;
  /** Who or what the item names: a student, a round. */
  subject: string;
  /** Where it happened: the class, or the round's exam. */
  context?: string;
  /** What the teacher wrote, on a reminder. */
  note?: string;
  /** A new message: whether it came in a class thread or a 1:1 thread. */
  detail?: ConversationKind;
};

/** What a teacher wrote to the students who still owe some work, and when. */
export type Reminder = { studentIds: string[]; text: string; at: string };

/** When one person read one item. */
export type InboxRead = { recipientId: string; itemId: string; readAt: string };
