/** UI fixtures only. Replace with authorized messaging and attachment contracts when available. */
import {
  CHAT_GIF_POSTER,
  CHAT_GIF_URL,
  CHAT_REACTIONS,
  MEDIA_KINDS,
  MESSAGE_SENDERS,
  MESSAGE_STATES,
} from "./messaging.constants";
import type { ChatDraft, ChatMedia, ChatMessage, MessagingModel } from "./messaging.types";

export const CHAT_GIFS: readonly ChatMedia[] = [
  {
    id: "study-celebration",
    preset: "study-celebration",
    kind: MEDIA_KINDS.GIF,
    name: "Study celebration",
    url: CHAT_GIF_URL,
    poster: CHAT_GIF_POSTER,
  },
];
export const CHAT_STICKERS: readonly ChatMedia[] = [
  {
    id: "sticker-encourage",
    preset: "sticker-encourage",
    kind: MEDIA_KINDS.STICKER,
    name: "You can do it",
    url: "",
    symbol: "🌟",
  },
  {
    id: "sticker-well-done",
    preset: "sticker-well-done",
    kind: MEDIA_KINDS.STICKER,
    name: "Well done",
    url: "",
    symbol: "🏆",
  },
  {
    id: "sticker-thanks",
    preset: "sticker-thanks",
    kind: MEDIA_KINDS.STICKER,
    name: "Thank you",
    url: "",
    symbol: "🙌",
  },
  {
    id: "sticker-study",
    preset: "sticker-study",
    kind: MEDIA_KINDS.STICKER,
    name: "Study time",
    url: "",
    symbol: "📚",
  },
];
export const CHAT_EMOJI = ["😊", "👍", "❤️", "🎉", "🙏", "📚", "✨", "💡"] as const;
export const CHAT_INCOMING_TEXT =
  "Thanks for your message. Let’s review the practice material together in our next lesson.";

export function createMessagingModel(): MessagingModel {
  const message = (
    id: string,
    sender: ChatMessage["sender"],
    text: string,
    changes: Partial<ChatMessage> = {},
  ): ChatMessage => ({
    id,
    threadId: "thread-chen",
    sender,
    text,
    media: [],
    replyToId: null,
    state: MESSAGE_STATES.READ,
    createdAt: "2026-12-02T08:54:00Z",
    editedAt: null,
    recalledAt: null,
    hidden: false,
    saved: false,
    reactions: [],
    ...changes,
  });
  return {
    sequence: 100,
    threads: [
      {
        id: "thread-chen",
        name: "Mira Chen",
        context: "Chinese I · Foundations",
        role: "instructor",
        unread: 2,
        pinned: true,
        muted: false,
        receiptsEnabled: true,
      },
      {
        id: "thread-hughes",
        name: "Alex Hughes",
        context: "English · Everyday Communication",
        role: "instructor",
        unread: 0,
        pinned: false,
        muted: false,
        receiptsEnabled: true,
      },
      {
        id: "thread-support",
        name: "Learning support",
        context: "Learning account",
        role: "support",
        unread: 0,
        pinned: false,
        muted: true,
        receiptsEnabled: true,
      },
    ],
    messages: [
      message("message-old", MESSAGE_SENDERS.SELF, "I’m working through the tone exercises.", {
        createdAt: "2026-12-01T08:30:00Z",
      }),
      message("message-1", MESSAGE_SENDERS.PEER, "Hello! How is your practice going this week?", {
        createdAt: "2026-12-02T08:52:00Z",
      }),
      message(
        "message-2",
        MESSAGE_SENDERS.SELF,
        "The third tone is getting easier. Could we review my notes?",
        { saved: true, reactions: [{ code: CHAT_REACTIONS.LIKE, mine: false, others: 1 }] },
      ),
      message(
        "message-3",
        MESSAGE_SENDERS.PEER,
        "Of course. Here is the practice sheet for our next lesson.",
        {
          createdAt: "2026-12-02T08:56:00Z",
          media: [
            {
              id: "sample-image",
              kind: MEDIA_KINDS.IMAGE,
              name: "Practice inspiration",
              url: "/images/courses/lantern.jpg",
            },
          ],
        },
      ),
      message(
        "message-4",
        MESSAGE_SENDERS.PEER,
        "Try the Unit 4 recording before Friday. You’re making steady progress.",
        { createdAt: "2026-12-02T08:58:00Z" },
      ),
      message("message-5", MESSAGE_SENDERS.SELF, "Thank you! I’ll practice before our lesson.", {
        createdAt: "2026-12-02T08:59:00Z",
        state: MESSAGE_STATES.DELIVERED,
        replyToId: "message-4",
      }),
      message("message-6", MESSAGE_SENDERS.PEER, "I’ve left feedback on your writing task.", {
        threadId: "thread-hughes",
        createdAt: "2026-12-02T08:40:00Z",
      }),
      message("message-7", MESSAGE_SENDERS.SELF, "I’ll read it this afternoon.", {
        threadId: "thread-hughes",
        state: MESSAGE_STATES.SENT,
        createdAt: "2026-12-02T08:41:00Z",
      }),
      message(
        "message-8",
        MESSAGE_SENDERS.PEER,
        "Your certificate download should work now. Let us know if you need help.",
        { threadId: "thread-support", createdAt: "2026-12-01T10:00:00Z" },
      ),
    ],
  };
}
export const EMPTY_CHAT_DRAFT = {
  text: "",
  media: [],
  replyToId: null,
} satisfies ChatDraft;
