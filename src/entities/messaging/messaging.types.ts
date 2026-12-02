import type {
  CHAT_PRESET_IDS,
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
export type ChatMessage = {
  id: string;
  threadId: string;
  sender: MessageSender;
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
export type ChatThread = {
  id: string;
  name: string;
  context: string;
  role: "instructor" | "support";
  unread: number;
  pinned: boolean;
  muted: boolean;
  receiptsEnabled: boolean;
};
export type ChatDraft = { text: string; media: ChatMedia[]; replyToId: string | null };
export type MessagingModel = { threads: ChatThread[]; messages: ChatMessage[]; sequence: number };
export type ChatCommand =
  | { kind: typeof CHAT_ACTIONS.SEND; threadId: string; draft: ChatDraft }
  | { kind: typeof CHAT_ACTIONS.SETTLE; messageId: string; success: boolean }
  | { kind: typeof CHAT_ACTIONS.INCOMING; threadId: string; isOpen: boolean }
  | {
      kind:
        | typeof CHAT_ACTIONS.OPEN
        | typeof CHAT_ACTIONS.PIN
        | typeof CHAT_ACTIONS.MUTE
        | typeof CHAT_ACTIONS.RECEIPTS;
      threadId: string;
    }
  | {
      kind: typeof CHAT_ACTIONS.RECEIPT;
      threadId: string;
      state: typeof MESSAGE_STATES.DELIVERED | typeof MESSAGE_STATES.READ;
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
  { ok: true; model: MessagingModel; messageId?: string } | { ok: false; error: ChatError };
