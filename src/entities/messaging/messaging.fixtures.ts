/** UI fixtures only. Replace with authorized messaging and attachment contracts when available. */
import type { TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import {
  CHAT_GIF_POSTER,
  CHAT_GIF_URL,
  CHAT_REACTIONS,
  CONVERSATION_KINDS,
  MEDIA_KINDS,
  MESSAGE_STATES,
} from "./messaging.constants";
import { classThreadId, directThreadId } from "./messaging.selectors";
import type { ChatDraft, ChatMedia, Conversation, MessagingState, StoredMessage } from "./messaging.types";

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
const EMPTY_MESSAGING: MessagingState = { conversations: [], messages: [], sequence: 0 };
export function createEmptyMessagingState(): MessagingState {
  return EMPTY_MESSAGING;
}

/**
 * A few days of talk in the first class: the class thread, a 1:1 thread whose last word is the
 * teacher's, and a student's question the teacher has not read. Times sit before the class clock,
 * so every seeded message is already in the past. Replace with the conversation API when it exists.
 */
export function createMessagingState(cohorts: readonly TeachingCohort[]): MessagingState {
  const cohort = cohorts[0];
  const first = cohort?.members.at(0);
  const second = cohort?.members.at(1);
  if (!cohort || !first || !second) {
    return EMPTY_MESSAGING;
  }
  const teacherId = cohort.instructorId;
  const classId = classThreadId(cohort.id);
  const firstId = directThreadId(teacherId, first.id);
  const secondId = directThreadId(teacherId, second.id);
  let seq = 0;
  const message = (
    conversationId: string,
    authorId: string,
    text: string,
    createdAt: string,
    changes: Partial<StoredMessage> = {},
  ): StoredMessage => {
    seq += 1;
    return {
      id: `message-${seq}`,
      seq,
      conversationId,
      authorId,
      text,
      media: [],
      replyToId: null,
      state: MESSAGE_STATES.SENT,
      createdAt,
      editedAt: null,
      recalledAt: null,
      hiddenBy: [],
      savedBy: [],
      reactions: [],
      ...changes,
    };
  };
  const conversation = (
    id: string,
    kind: Conversation["kind"],
    studentId: string | null,
    createdAt: string,
    reads: Record<string, number>,
  ): Conversation => ({
    id,
    kind,
    cohortId: cohort.id,
    teacherId,
    studentId,
    createdAt,
    reads,
    pinnedBy: [],
    mutedBy: [],
    receiptsOffBy: [],
  });
  const messages = [
    message(
      classId,
      teacherId,
      "Chào cả lớp, tuần này mình luyện nghe ở Unit 4. Hạn nộp bài là thứ Sáu nhé.",
      "2026-12-02T01:00:00Z",
    ),
    message(classId, first.id, "Thưa cô, bài nghe có được làm lại không ạ?", "2026-12-02T01:12:00Z"),
    message(classId, teacherId, "Được nhé, các bạn làm lại được một lần trước hạn.", "2026-12-02T01:20:00Z", {
      replyToId: "message-2",
    }),
    message(classId, second.id, "Cảm ơn cô, mình hiểu rồi ạ.", "2026-12-02T01:31:00Z", {
      reactions: [{ code: CHAT_REACTIONS.LIKE, by: [teacherId] }],
    }),
    message(
      firstId,
      teacherId,
      "Chào bạn, mình đã xem bài viết của bạn. Phần mở bài rất tốt, bạn xem thêm góp ý ở cuối bài nhé.",
      "2026-12-02T03:00:00Z",
    ),
    message(firstId, first.id, "Cảm ơn cô ạ, mình sẽ sửa lại trong tối nay.", "2026-12-02T03:25:00Z"),
    message(firstId, teacherId, "Hạn là thứ Sáu, bạn cứ thong thả nhé.", "2026-12-02T03:30:00Z"),
    message(
      secondId,
      second.id,
      "Cô ơi, mình xin nộp bài muộn một ngày được không ạ?",
      "2026-12-03T00:30:00Z",
    ),
  ];
  const seen = Object.fromEntries(cohort.members.map((member) => [member.id, 4]));
  return {
    sequence: seq,
    messages,
    conversations: [
      conversation(classId, CONVERSATION_KINDS.CLASS, null, "2026-12-02T01:00:00Z", {
        ...seen,
        [teacherId]: 4,
        [first.id]: 2,
      }),
      conversation(firstId, CONVERSATION_KINDS.DIRECT, first.id, "2026-12-02T03:00:00Z", {
        [teacherId]: 7,
        [first.id]: 6,
      }),
      conversation(secondId, CONVERSATION_KINDS.DIRECT, second.id, "2026-12-03T00:30:00Z", {
        [second.id]: 8,
      }),
    ],
  };
}
export const EMPTY_CHAT_DRAFT = {
  text: "",
  media: [],
  replyToId: null,
} satisfies ChatDraft;
