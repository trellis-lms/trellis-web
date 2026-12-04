import {
  CHAT_ACTIONS,
  CHAT_ERRORS,
  CHAT_IMAGE_MIME_TYPES,
  CHAT_MAX_FILE_BYTES,
  CHAT_MAX_MEDIA,
  CHAT_NOW,
  CHAT_RECALL_WINDOW_MS,
  CHAT_SECOND_MS,
  CHAT_TEXT_LIMIT,
  MEDIA_KINDS,
  MESSAGE_SENDERS,
  MESSAGE_STATES,
} from "./messaging.constants";
import { CHAT_GIFS, CHAT_INCOMING_TEXT, CHAT_STICKERS } from "./messaging.fixtures";
import type {
  ChatCommand,
  ChatError,
  ChatMedia,
  ChatMessage,
  ChatResult,
  MessagingModel,
} from "./messaging.types";

export function chatTimestamp(sequence: number): string {
  return new Date(new Date(CHAT_NOW).getTime() + sequence * CHAT_SECOND_MS).toISOString();
}

export function availableMessage(message: ChatMessage): boolean {
  return !message.hidden && !message.recalledAt;
}
export function canReviseMessage(message: ChatMessage, now: string = CHAT_NOW): boolean {
  const age = new Date(now).getTime() - new Date(message.createdAt).getTime();
  return (
    message.sender === MESSAGE_SENDERS.SELF &&
    availableMessage(message) &&
    message.state !== MESSAGE_STATES.SENDING &&
    message.state !== MESSAGE_STATES.ERROR &&
    age >= 0 &&
    age <= CHAT_RECALL_WINDOW_MS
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

function validate(model: MessagingModel, command: ChatCommand, now: string): ChatError | null {
  if ("threadId" in command) {
    if (!model.threads.some((thread) => thread.id === command.threadId)) {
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
        model.messages.some(
          (item) => item.threadId === command.threadId && item.state === MESSAGE_STATES.SENDING,
        )
      ) {
        return CHAT_ERRORS.BUSY;
      }
      if (
        command.draft.replyToId &&
        !model.messages.some(
          (item) =>
            item.id === command.draft.replyToId &&
            item.threadId === command.threadId &&
            availableMessage(item) &&
            item.state !== MESSAGE_STATES.ERROR &&
            item.state !== MESSAGE_STATES.SENDING,
        )
      ) {
        return CHAT_ERRORS.REPLY;
      }
    }
    return null;
  }
  const item = model.messages.find((row) => row.id === command.messageId && !row.hidden);
  if (!item) {
    return CHAT_ERRORS.NOT_FOUND;
  }
  if (command.kind === CHAT_ACTIONS.SETTLE) {
    return item.state === MESSAGE_STATES.SENDING && item.sender === MESSAGE_SENDERS.SELF
      ? null
      : CHAT_ERRORS.STATE;
  }
  if (!availableMessage(item)) {
    return CHAT_ERRORS.STATE;
  }
  if (command.kind === CHAT_ACTIONS.HIDE && item.state === MESSAGE_STATES.ERROR) {
    return null;
  }
  if (command.kind === CHAT_ACTIONS.RETRY) {
    if (item.sender !== MESSAGE_SENDERS.SELF) {
      return CHAT_ERRORS.FORBIDDEN;
    }
    if (
      model.messages.some((row) => row.threadId === item.threadId && row.state === MESSAGE_STATES.SENDING)
    ) {
      return CHAT_ERRORS.BUSY;
    }
    return item.state === MESSAGE_STATES.ERROR ? null : CHAT_ERRORS.STATE;
  }
  if (command.kind === CHAT_ACTIONS.EDIT || command.kind === CHAT_ACTIONS.RECALL) {
    if (item.sender !== MESSAGE_SENDERS.SELF) {
      return CHAT_ERRORS.FORBIDDEN;
    }
    if (!canReviseMessage(item, now)) {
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

export function applyChatCommand(model: MessagingModel, command: ChatCommand): ChatResult {
  const sequence = model.sequence + 1;
  const now = chatTimestamp(sequence);
  const error = validate(model, command, now);
  if (error) {
    return { ok: false, error };
  }
  const next = { ...model, sequence };
  if (command.kind === CHAT_ACTIONS.SEND || command.kind === CHAT_ACTIONS.INCOMING) {
    const sending = command.kind === CHAT_ACTIONS.SEND;
    const id = `message-${sequence}`;
    const message: ChatMessage = {
      id,
      threadId: command.threadId,
      sender: sending ? MESSAGE_SENDERS.SELF : MESSAGE_SENDERS.PEER,
      text: sending ? command.draft.text.trim() : CHAT_INCOMING_TEXT,
      media: sending ? [...command.draft.media] : [],
      replyToId: sending ? command.draft.replyToId : null,
      state: sending ? MESSAGE_STATES.SENDING : MESSAGE_STATES.DELIVERED,
      createdAt: now,
      editedAt: null,
      recalledAt: null,
      hidden: false,
      saved: false,
      reactions: [],
    };
    next.messages = [...model.messages, message];
    if (!sending && !command.isOpen) {
      next.threads = model.threads.map((thread) =>
        thread.id === command.threadId ? { ...thread, unread: thread.unread + 1 } : thread,
      );
    }
    return { ok: true, model: next, messageId: id };
  }
  if ("threadId" in command) {
    if (command.kind === CHAT_ACTIONS.RECEIPT) {
      next.messages = model.messages.map((item) =>
        item.threadId === command.threadId &&
        item.sender === MESSAGE_SENDERS.SELF &&
        availableMessage(item) &&
        (item.state === MESSAGE_STATES.SENT || item.state === MESSAGE_STATES.DELIVERED)
          ? { ...item, state: command.state }
          : item,
      );
    } else {
      next.threads = model.threads.map((thread) =>
        thread.id !== command.threadId
          ? thread
          : {
              ...thread,
              unread: command.kind === CHAT_ACTIONS.OPEN ? 0 : thread.unread,
              pinned: command.kind === CHAT_ACTIONS.PIN ? !thread.pinned : thread.pinned,
              muted: command.kind === CHAT_ACTIONS.MUTE ? !thread.muted : thread.muted,
              receiptsEnabled:
                command.kind === CHAT_ACTIONS.RECEIPTS ? !thread.receiptsEnabled : thread.receiptsEnabled,
            },
      );
    }
    return { ok: true, model: next };
  }
  next.messages = model.messages.map((item) => {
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
        return { ...item, text: "", media: [], reactions: [], recalledAt: now, saved: false };
      case CHAT_ACTIONS.HIDE:
        return { ...item, hidden: true, saved: false };
      case CHAT_ACTIONS.SAVE:
        return { ...item, saved: !item.saved };
      case CHAT_ACTIONS.REACT: {
        const current = item.reactions.find((reaction) => reaction.code === command.reaction);
        const reactions = current
          ? item.reactions.map((reaction) =>
              reaction.code === command.reaction ? { ...reaction, mine: !reaction.mine } : reaction,
            )
          : [...item.reactions, { code: command.reaction, mine: true, others: 0 }];
        return { ...item, reactions: reactions.filter((reaction) => reaction.mine || reaction.others > 0) };
      }
    }
  });
  return { ok: true, model: next, messageId: command.messageId };
}
