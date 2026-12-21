import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { markInboxRead } from "@/entities/instructor/inbox/inbox.preview";
import {
  CHAT_ACTIONS,
  CHAT_ERRORS,
  CHAT_IMAGE_MIME_TYPES,
  CHAT_MAX_FILE_BYTES,
  CHAT_MAX_MEDIA,
  CHAT_RECALL_WINDOW_MS,
  CHAT_SECOND_MS,
  CHAT_TEXT_LIMIT,
  CONVERSATION_KINDS,
  MEDIA_KINDS,
  MESSAGE_SENDERS,
  MESSAGE_STATES,
} from "./messaging.constants";
import { CHAT_GIFS, CHAT_STICKERS } from "./messaging.fixtures";
import {
  allConversations,
  directThreadId,
  findConversation,
  latestUnreadFromOthers,
  messageInboxId,
  messagesOf,
  participantIds,
} from "./messaging.selectors";
import type {
  ChatCommand,
  ChatError,
  ChatMedia,
  ChatMessage,
  ChatResult,
  Conversation,
  MessagingState,
  StoredMessage,
} from "./messaging.types";

export function availableMessage(message: Pick<ChatMessage, "hidden" | "recalledAt">): boolean {
  return !message.hidden && !message.recalledAt;
}
function inReviseWindow(createdAt: string, now: string): boolean {
  const age = new Date(now).getTime() - new Date(createdAt).getTime();
  return age >= 0 && age <= CHAT_RECALL_WINDOW_MS;
}
export function canReviseMessage(message: ChatMessage, now: string): boolean {
  return (
    message.sender === MESSAGE_SENDERS.SELF &&
    availableMessage(message) &&
    message.state !== MESSAGE_STATES.SENDING &&
    message.state !== MESSAGE_STATES.ERROR &&
    inReviseWindow(message.createdAt, now)
  );
}
export function validChatMedia(media: ChatMedia[]): boolean {
  return (
    media.length <= CHAT_MAX_MEDIA &&
    new Set(media.map((item) => item.id)).size === media.length &&
    media.every((item) => {
      if (item.kind === MEDIA_KINDS.STICKER) {
        return CHAT_STICKERS.some((preset) => preset.id === item.id && preset.symbol === item.symbol);
      }
      if (
        item.kind === MEDIA_KINDS.GIF &&
        CHAT_GIFS.some(
          (preset) => preset.id === item.id && preset.url === item.url && preset.poster === item.poster,
        )
      ) {
        return true;
      }
      return (
        (item.kind === MEDIA_KINDS.IMAGE || item.kind === MEDIA_KINDS.GIF) &&
        item.url.startsWith("blob:") &&
        typeof item.bytes === "number" &&
        item.bytes > 0 &&
        item.bytes <= CHAT_MAX_FILE_BYTES &&
        CHAT_IMAGE_MIME_TYPES.some((mime) => mime === item.mime)
      );
    })
  );
}

/**
 * New messages are stamped at the class clock, or one second after the last message when that is
 * already at or past the clock, so order is kept and nothing reads as sent "in the future".
 */
export function nextChatTime(state: MessagingState, clock: string): string {
  const last = state.messages.reduce((latest, item) => Math.max(latest, Date.parse(item.createdAt)), 0);
  return new Date(Math.max(Date.parse(clock), last + CHAT_SECOND_MS)).toISOString();
}

function liveForViewer(item: StoredMessage, viewerId: string): boolean {
  return !item.hiddenBy.includes(viewerId);
}
function replyable(item: StoredMessage, viewerId: string): boolean {
  return (
    liveForViewer(item, viewerId) &&
    !item.recalledAt &&
    item.state !== MESSAGE_STATES.ERROR &&
    item.state !== MESSAGE_STATES.SENDING
  );
}

/** The one pair a 1:1 thread may join: a teacher and a student of one of the teacher's classes. */
function directCohortId(model: InstructorModel, viewerId: string, peerId: string): string | null {
  const cohort = model.teachingCohorts.find(
    (item) =>
      !item.personal.archived &&
      ((item.instructorId === viewerId && item.members.some((member) => member.id === peerId)) ||
        (item.instructorId === peerId && item.members.some((member) => member.id === viewerId))),
  );
  return cohort?.id ?? null;
}

function validate(
  model: InstructorModel,
  command: ChatCommand,
  viewerId: string,
  now: string,
): ChatError | null {
  const state = model.messaging;
  if (command.kind === CHAT_ACTIONS.START) {
    return command.peerId !== viewerId && directCohortId(model, viewerId, command.peerId)
      ? null
      : CHAT_ERRORS.FORBIDDEN;
  }
  if ("threadId" in command) {
    const conversation = findConversation(model, command.threadId);
    if (!conversation || !participantIds(model, conversation).includes(viewerId)) {
      return CHAT_ERRORS.NOT_FOUND;
    }
    if (command.kind === CHAT_ACTIONS.SEND) {
      if (!command.draft.text.trim() && !command.draft.media.length) {
        return CHAT_ERRORS.REQUIRED;
      }
      if (command.draft.text.length > CHAT_TEXT_LIMIT) {
        return CHAT_ERRORS.LENGTH;
      }
      if (!validChatMedia(command.draft.media)) {
        return CHAT_ERRORS.MEDIA;
      }
      if (
        state.messages.some(
          (item) =>
            item.conversationId === command.threadId &&
            item.authorId === viewerId &&
            item.state === MESSAGE_STATES.SENDING,
        )
      ) {
        return CHAT_ERRORS.BUSY;
      }
      if (
        command.draft.replyToId &&
        !state.messages.some(
          (item) =>
            item.id === command.draft.replyToId &&
            item.conversationId === command.threadId &&
            replyable(item, viewerId),
        )
      ) {
        return CHAT_ERRORS.REPLY;
      }
    }
    return null;
  }
  const item = state.messages.find((row) => row.id === command.messageId);
  const conversation = item && findConversation(model, item.conversationId);
  if (
    !item ||
    !conversation ||
    !participantIds(model, conversation).includes(viewerId) ||
    !liveForViewer(item, viewerId)
  ) {
    return CHAT_ERRORS.NOT_FOUND;
  }
  const own = item.authorId === viewerId;
  if (command.kind === CHAT_ACTIONS.SETTLE) {
    return item.state === MESSAGE_STATES.SENDING && own ? null : CHAT_ERRORS.STATE;
  }
  if (item.recalledAt) {
    return CHAT_ERRORS.STATE;
  }
  if (command.kind === CHAT_ACTIONS.HIDE && item.state === MESSAGE_STATES.ERROR) {
    return null;
  }
  if (command.kind === CHAT_ACTIONS.RETRY) {
    if (!own) {
      return CHAT_ERRORS.FORBIDDEN;
    }
    if (
      state.messages.some(
        (row) =>
          row.conversationId === item.conversationId &&
          row.authorId === viewerId &&
          row.state === MESSAGE_STATES.SENDING,
      )
    ) {
      return CHAT_ERRORS.BUSY;
    }
    return item.state === MESSAGE_STATES.ERROR ? null : CHAT_ERRORS.STATE;
  }
  if (command.kind === CHAT_ACTIONS.EDIT || command.kind === CHAT_ACTIONS.RECALL) {
    if (!own) {
      return CHAT_ERRORS.FORBIDDEN;
    }
    if (
      item.state === MESSAGE_STATES.SENDING ||
      item.state === MESSAGE_STATES.ERROR ||
      !inReviseWindow(item.createdAt, now)
    ) {
      return CHAT_ERRORS.EXPIRED;
    }
    if (command.kind === CHAT_ACTIONS.EDIT && (!item.text || !command.text.trim())) {
      return CHAT_ERRORS.REQUIRED;
    }
    if (command.kind === CHAT_ACTIONS.EDIT && command.text.length > CHAT_TEXT_LIMIT) {
      return CHAT_ERRORS.LENGTH;
    }
  }
  if (item.state === MESSAGE_STATES.SENDING || item.state === MESSAGE_STATES.ERROR) {
    return CHAT_ERRORS.STATE;
  }
  return null;
}

function toggled(list: readonly string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

function upsertConversation(state: MessagingState, conversation: Conversation): Conversation[] {
  return state.conversations.some((item) => item.id === conversation.id)
    ? state.conversations.map((item) => (item.id === conversation.id ? conversation : item))
    : [...state.conversations, conversation];
}

function applyThreadCommand(
  model: InstructorModel,
  command: Extract<ChatCommand, { threadId: string; kind: "open" | "pin" | "mute" | "receipts" }>,
  viewerId: string,
  now: string,
): InstructorModel {
  const state = model.messaging;
  const found = findConversation(model, command.threadId);
  if (!found) {
    return model;
  }
  const conversation: Conversation = found.createdAt ? found : { ...found, createdAt: now };
  const latest = messagesOf(model, conversation.id).reduce((top, item) => Math.max(top, item.seq), 0);
  const next: Conversation = {
    ...conversation,
    reads:
      command.kind === CHAT_ACTIONS.OPEN
        ? { ...conversation.reads, [viewerId]: Math.max(latest, conversation.reads[viewerId] ?? 0) }
        : conversation.reads,
    pinnedBy:
      command.kind === CHAT_ACTIONS.PIN ? toggled(conversation.pinnedBy, viewerId) : conversation.pinnedBy,
    mutedBy:
      command.kind === CHAT_ACTIONS.MUTE ? toggled(conversation.mutedBy, viewerId) : conversation.mutedBy,
    receiptsOffBy:
      command.kind === CHAT_ACTIONS.RECEIPTS
        ? toggled(conversation.receiptsOffBy, viewerId)
        : conversation.receiptsOffBy,
  };
  const unread = latestUnreadFromOthers(model, conversation, viewerId);
  const opened = { ...model, messaging: { ...state, conversations: upsertConversation(state, next) } };
  // Opening the thread is what reads its bell item, so the bell and the thread never disagree.
  return command.kind === CHAT_ACTIONS.OPEN && unread
    ? markInboxRead(opened, viewerId, [messageInboxId(unread.id)], now)
    : opened;
}

function applyMessageCommand(
  state: MessagingState,
  command: Extract<ChatCommand, { messageId: string }>,
  viewerId: string,
  now: string,
): StoredMessage[] {
  return state.messages.map((item) => {
    if (item.id !== command.messageId) {
      return item;
    }
    switch (command.kind) {
      case CHAT_ACTIONS.SETTLE:
        return { ...item, state: command.success ? MESSAGE_STATES.SENT : MESSAGE_STATES.ERROR };
      case CHAT_ACTIONS.RETRY:
        return { ...item, state: MESSAGE_STATES.SENDING };
      case CHAT_ACTIONS.EDIT:
        return { ...item, text: command.text.trim(), editedAt: now };
      case CHAT_ACTIONS.RECALL:
        return { ...item, text: "", media: [], reactions: [], recalledAt: now, savedBy: [] };
      case CHAT_ACTIONS.HIDE:
        return {
          ...item,
          hiddenBy: [...item.hiddenBy, viewerId],
          savedBy: item.savedBy.filter((id) => id !== viewerId),
        };
      case CHAT_ACTIONS.SAVE:
        return { ...item, savedBy: toggled(item.savedBy, viewerId) };
      case CHAT_ACTIONS.REACT: {
        const exists = item.reactions.some((reaction) => reaction.code === command.reaction);
        const reactions = exists
          ? item.reactions.map((reaction) =>
              reaction.code === command.reaction
                ? { ...reaction, by: toggled(reaction.by, viewerId) }
                : reaction,
            )
          : [...item.reactions, { code: command.reaction, by: [viewerId] }];
        return { ...item, reactions: reactions.filter((reaction) => reaction.by.length > 0) };
      }
    }
  });
}

/**
 * One command from one person, applied to the shared store: what the teacher sends is what the
 * student reads after switching account. `clock` is the class clock, so new messages never sit
 * before the sample's own.
 */
export function applyChatCommand(
  model: InstructorModel,
  command: ChatCommand,
  viewerId: string,
  clock: string,
): ChatResult {
  const state = model.messaging;
  const now = nextChatTime(state, clock);
  const error = validate(model, command, viewerId, now);
  if (error) {
    return { ok: false, error };
  }
  if (command.kind === CHAT_ACTIONS.START) {
    const cohortId = directCohortId(model, viewerId, command.peerId);
    const teacherSide = model.teachingCohorts.some(
      (cohort) => cohort.id === cohortId && cohort.instructorId === viewerId,
    );
    const teacherId = teacherSide ? viewerId : command.peerId;
    const studentId = teacherSide ? command.peerId : viewerId;
    const threadId = directThreadId(teacherId, studentId);
    if (!cohortId || allConversations(model).some((item) => item.id === threadId)) {
      return { ok: true, model, threadId };
    }
    const created: Conversation = {
      id: threadId,
      kind: CONVERSATION_KINDS.DIRECT,
      cohortId,
      teacherId,
      studentId,
      createdAt: now,
      reads: {},
      pinnedBy: [],
      mutedBy: [],
      receiptsOffBy: [],
    };
    return {
      ok: true,
      model: { ...model, messaging: { ...state, conversations: [...state.conversations, created] } },
      threadId,
    };
  }
  if (command.kind === CHAT_ACTIONS.SEND) {
    const sequence = state.sequence + 1;
    const id = `message-${sequence}`;
    const message: StoredMessage = {
      id,
      seq: sequence,
      conversationId: command.threadId,
      authorId: viewerId,
      text: command.draft.text.trim(),
      media: [...command.draft.media],
      replyToId: command.draft.replyToId,
      state: MESSAGE_STATES.SENDING,
      createdAt: now,
      editedAt: null,
      recalledAt: null,
      hiddenBy: [],
      savedBy: [],
      reactions: [],
    };
    const found = findConversation(model, command.threadId);
    // A class thread is stored on its first message.
    const conversation = found && { ...found, createdAt: found.createdAt || now };
    return {
      ok: true,
      model: {
        ...model,
        messaging: {
          sequence,
          conversations: conversation ? upsertConversation(state, conversation) : state.conversations,
          messages: [...state.messages, message],
        },
      },
      messageId: id,
    };
  }
  if ("threadId" in command) {
    return { ok: true, model: applyThreadCommand(model, command, viewerId, now) };
  }
  return {
    ok: true,
    model: {
      ...model,
      messaging: { ...state, messages: applyMessageCommand(state, command, viewerId, now) },
    },
    messageId: command.messageId,
  };
}
