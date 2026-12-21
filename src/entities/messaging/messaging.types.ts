import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type {
  CHAT_PRESET_IDS,
  CONVERSATION_KINDS,
  PEER_ROLES,
  CHAT_ACTIONS,
  CHAT_ERRORS,
  CHAT_REACTIONS,
  MEDIA_KINDS,
  MESSAGE_SENDERS,
  MESSAGE_STATES,
} from "./messaging.constants";
export type MessageState = (typeof MESSAGE_STATES)[keyof typeof MESSAGE_STATES];
export type MessageSender = (typeof MESSAGE_SENDERS)[keyof typeof MESSAGE_SENDERS];
export type MediaKind = (typeof MEDIA_KINDS)[keyof typeof MEDIA_KINDS];
export type ChatError = (typeof CHAT_ERRORS)[keyof typeof CHAT_ERRORS];
export type ChatReaction = (typeof CHAT_REACTIONS)[keyof typeof CHAT_REACTIONS];
export type ChatMedia = {
  id: string;
  preset?: (typeof CHAT_PRESET_IDS)[keyof typeof CHAT_PRESET_IDS];
  kind: MediaKind;
  name: string;
  url: string;
  poster?: string;
  symbol?: string;
  bytes?: number;
  mime?: string;
};
export type ConversationKind = (typeof CONVERSATION_KINDS)[keyof typeof CONVERSATION_KINDS];
export type PeerRole = (typeof PEER_ROLES)[keyof typeof PEER_ROLES];

/** What the store keeps of a message; one message, seen differently by each participant. */
export type StoredMessage = {
  id: string;
  /** Position in the whole store; read marks point at it. */
  seq: number;
  conversationId: string;
  authorId: string;
  text: string;
  media: ChatMedia[];
  replyToId: string | null;
  /** Only the author's own delivery; "read" is derived from the other side's read mark. */
  state: MessageState;
  createdAt: string;
  editedAt: string | null;
  recalledAt: string | null;
  hiddenBy: string[];
  savedBy: string[];
  reactions: { code: ChatReaction; by: string[] }[];
};
/** A class thread (the teacher and every member of the class) or a 1:1 thread (teacher and one student). */
export type Conversation = {
  id: string;
  kind: ConversationKind;
  cohortId: string;
  teacherId: string;
  /** Set for a 1:1 thread. */
  studentId: string | null;
  createdAt: string;
  /** Per participant: the `seq` of the last message they have seen. */
  reads: Record<string, number>;
  pinnedBy: string[];
  mutedBy: string[];
  receiptsOffBy: string[];
};
export type MessagingState = { conversations: Conversation[]; messages: StoredMessage[]; sequence: number };

/** A message as one viewer sees it. */
export type ChatMessage = {
  id: string;
  threadId: string;
  sender: MessageSender;
  authorName: string;
  text: string;
  media: ChatMedia[];
  replyToId: string | null;
  state: MessageState;
  createdAt: string;
  editedAt: string | null;
  recalledAt: string | null;
  hidden: boolean;
  saved: boolean;
  reactions: { code: ChatReaction; mine: boolean; others: number }[];
};
/** A thread as one viewer sees it. */
export type ChatThread = {
  id: string;
  kind: ConversationKind;
  name: string;
  /** The class a 1:1 thread started in; empty for a class thread. */
  context: string;
  peerRole: PeerRole;
  memberCount: number;
  unread: number;
  pinned: boolean;
  muted: boolean;
  receiptsEnabled: boolean;
  lastAt: string;
};
export type ChatDraft = { text: string; media: ChatMedia[]; replyToId: string | null };
/** What the screens read: the viewer's threads and messages, and the time new messages would get. */
export type MessagingModel = { threads: ChatThread[]; messages: ChatMessage[]; now: string };
export type ChatCommand =
  | { kind: typeof CHAT_ACTIONS.SEND; threadId: string; draft: ChatDraft }
  | { kind: typeof CHAT_ACTIONS.SETTLE; messageId: string; success: boolean }
  | { kind: typeof CHAT_ACTIONS.START; peerId: string }
  | {
      kind:
        | typeof CHAT_ACTIONS.OPEN
        | typeof CHAT_ACTIONS.PIN
        | typeof CHAT_ACTIONS.MUTE
        | typeof CHAT_ACTIONS.RECEIPTS;
      threadId: string;
    }
  | { kind: typeof CHAT_ACTIONS.EDIT; messageId: string; text: string }
  | { kind: typeof CHAT_ACTIONS.REACT; messageId: string; reaction: ChatReaction }
  | {
      kind:
        | typeof CHAT_ACTIONS.RETRY
        | typeof CHAT_ACTIONS.RECALL
        | typeof CHAT_ACTIONS.HIDE
        | typeof CHAT_ACTIONS.SAVE;
      messageId: string;
    };
export type ChatResult =
  | { ok: true; model: InstructorModel; messageId?: string; threadId?: string }
  | { ok: false; error: ChatError };
/** A person the viewer may start a 1:1 thread with. */
export type ChatContact = { id: string; name: string; classes: string[] };
