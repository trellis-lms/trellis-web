import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import { INBOX_KINDS } from "@/entities/instructor/inbox/inbox.constants";
import type { InboxItem } from "@/entities/instructor/inbox/inbox.types";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import {
  CONVERSATION_KINDS,
  MESSAGE_SENDERS,
  MESSAGE_STATES,
  PEER_ROLES,
  THREAD_ID_PREFIXES,
} from "./messaging.constants";
import type {
  ChatContact,
  ChatMessage,
  ChatThread,
  Conversation,
  MessagingModel,
  StoredMessage,
} from "./messaging.types";

export const classThreadId = (cohortId: string): string => `${THREAD_ID_PREFIXES.CLASS}${cohortId}`;
export const directThreadId = (teacherId: string, studentId: string): string =>
  `${THREAD_ID_PREFIXES.DIRECT}${teacherId}-${studentId}`;
export const messageInboxId = (messageId: string): string => `${INBOX_KINDS.NEW_MESSAGE}:${messageId}`;

function blankClassThread(cohort: TeachingCohort): Conversation {
  return {
    id: classThreadId(cohort.id),
    kind: CONVERSATION_KINDS.CLASS,
    cohortId: cohort.id,
    teacherId: cohort.instructorId,
    studentId: null,
    createdAt: "",
    reads: {},
    pinnedBy: [],
    mutedBy: [],
    receiptsOffBy: [],
  };
}

/** Every class has a thread from the day it exists, stored or not yet. */
export function allConversations(model: InstructorModel): Conversation[] {
  const stored = model.messaging.conversations;
  const known = new Set(stored.map((item) => item.id));
  const blank = model.teachingCohorts
    .filter((cohort) => !known.has(classThreadId(cohort.id)))
    .map(blankClassThread);
  return [...stored, ...blank];
}

export function findConversation(model: InstructorModel, id: string): Conversation | undefined {
  return allConversations(model).find((item) => item.id === id);
}

function cohortOf(model: InstructorModel, conversation: Conversation): TeachingCohort | undefined {
  return model.teachingCohorts.find((cohort) => cohort.id === conversation.cohortId);
}

/** The teacher and, for a class thread, whoever is a member of the class right now. */
export function participantIds(model: InstructorModel, conversation: Conversation): string[] {
  if (conversation.kind === CONVERSATION_KINDS.DIRECT) {
    return conversation.studentId ? [conversation.teacherId, conversation.studentId] : [];
  }
  const cohort = cohortOf(model, conversation);
  return cohort && !cohort.personal.archived
    ? [conversation.teacherId, ...cohort.members.map((member) => member.id)]
    : [];
}

export function visibleConversations(model: InstructorModel, viewerId: string): Conversation[] {
  return allConversations(model).filter((item) => participantIds(model, item).includes(viewerId));
}

export function personName(model: InstructorModel, personId: string): string {
  for (const cohort of model.teachingCohorts) {
    if (cohort.instructorId === personId) {
      return cohort.instructorName;
    }
    const member = cohort.members.find((item) => item.id === personId);
    if (member) {
      return member.name;
    }
  }
  return personId;
}

export function messagesOf(model: InstructorModel, conversationId: string): StoredMessage[] {
  return model.messaging.messages.filter((item) => item.conversationId === conversationId);
}

function unreadOf(model: InstructorModel, conversation: Conversation, viewerId: string): StoredMessage[] {
  const mark = conversation.reads[viewerId] ?? 0;
  return messagesOf(model, conversation.id).filter(
    (item) => item.authorId !== viewerId && item.seq > mark && !item.hiddenBy.includes(viewerId),
  );
}

export function totalUnread(model: InstructorModel, viewerId: string): number {
  return visibleConversations(model, viewerId).reduce(
    (sum, item) => sum + unreadOf(model, item, viewerId).length,
    0,
  );
}

/** The messages of this thread the viewer has not opened yet that count toward the bell. */
export function latestUnreadFromOthers(
  model: InstructorModel,
  conversation: Conversation,
  viewerId: string,
): StoredMessage | undefined {
  return unreadOf(model, conversation, viewerId)
    .filter((item) => !item.recalledAt)
    .at(-1);
}

function threadView(model: InstructorModel, conversation: Conversation, viewerId: string): ChatThread {
  const cohort = cohortOf(model, conversation);
  const teacherSide = viewerId === conversation.teacherId;
  const direct = conversation.kind === CONVERSATION_KINDS.DIRECT;
  const peerId = teacherSide ? (conversation.studentId ?? "") : conversation.teacherId;
  const last = messagesOf(model, conversation.id)
    .filter((item) => !item.hiddenBy.includes(viewerId))
    .at(-1);
  return {
    id: conversation.id,
    kind: conversation.kind,
    name: direct ? personName(model, peerId) : (cohort?.name ?? ""),
    context: direct ? (cohort?.name ?? "") : "",
    peerRole: teacherSide ? PEER_ROLES.STUDENT : PEER_ROLES.TEACHER,
    memberCount: participantIds(model, conversation).length,
    unread: unreadOf(model, conversation, viewerId).length,
    pinned: conversation.pinnedBy.includes(viewerId),
    muted: conversation.mutedBy.includes(viewerId),
    receiptsEnabled: !conversation.receiptsOffBy.includes(viewerId),
    lastAt: last?.createdAt ?? conversation.createdAt,
  };
}

function messageView(
  model: InstructorModel,
  message: StoredMessage,
  conversation: Conversation,
  viewerId: string,
): ChatMessage {
  const self = message.authorId === viewerId;
  const readByOther = participantIds(model, conversation).some(
    (id) => id !== message.authorId && (conversation.reads[id] ?? 0) >= message.seq,
  );
  return {
    id: message.id,
    threadId: message.conversationId,
    sender: self ? MESSAGE_SENDERS.SELF : MESSAGE_SENDERS.PEER,
    authorName: personName(model, message.authorId),
    text: message.text,
    media: message.media,
    replyToId: message.replyToId,
    state: self && message.state === MESSAGE_STATES.SENT && readByOther ? MESSAGE_STATES.READ : message.state,
    createdAt: message.createdAt,
    editedAt: message.editedAt,
    recalledAt: message.recalledAt,
    hidden: message.hiddenBy.includes(viewerId),
    saved: message.savedBy.includes(viewerId),
    reactions: message.reactions.map((reaction) => ({
      code: reaction.code,
      mine: reaction.by.includes(viewerId),
      others: reaction.by.filter((id) => id !== viewerId).length,
    })),
  };
}

/** Threads newest activity first (pinned ones on top), and their messages, as one viewer sees them. */
export function messagingView(model: InstructorModel, viewerId: string, now: string): MessagingModel {
  const conversations = visibleConversations(model, viewerId);
  const ids = new Set(conversations.map((item) => item.id));
  const byId = new Map(conversations.map((item) => [item.id, item]));
  const threads = conversations
    .map((item) => threadView(model, item, viewerId))
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) || b.lastAt.localeCompare(a.lastAt) || a.id.localeCompare(b.id),
    );
  const messages = model.messaging.messages.flatMap((item) => {
    const conversation = byId.get(item.conversationId);
    return ids.has(item.conversationId) && conversation
      ? [messageView(model, item, conversation, viewerId)]
      : [];
  });
  return { threads, messages, now };
}

/** The people the viewer may start a 1:1 thread with: a teacher's students, or a student's teachers. */
export function contactsOf(model: InstructorModel, viewerId: string): ChatContact[] {
  const found = new Map<string, ChatContact>();
  const add = (id: string, name: string, className: string) => {
    const known = found.get(id);
    found.set(id, { id, name, classes: [...(known?.classes ?? []), className] });
  };
  for (const cohort of model.teachingCohorts.filter((item) => !item.personal.archived)) {
    if (cohort.instructorId === viewerId) {
      cohort.members.forEach((member) => add(member.id, member.name, cohort.name));
    } else if (cohort.members.some((member) => member.id === viewerId)) {
      add(cohort.instructorId, cohort.instructorName, cohort.name);
    }
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Where the viewer opens a thread: the teacher in the teaching area, a student in the learning area. */
export function threadHref(conversation: Conversation, viewerId: string): string {
  return viewerId === conversation.teacherId
    ? STUDIO_ROUTES.studioMessageThread(conversation.id)
    : LEARNING_ROUTES.learnMessageThread(conversation.id);
}

/**
 * The bell's message items: one per thread that has something new for the viewer, plus the ones the
 * viewer already read, so reading a thread keeps its history in the inbox.
 */
export function newMessageItems(model: InstructorModel, viewerId: string): InboxItem[] {
  const read = new Set(
    model.inboxReads.filter((item) => item.recipientId === viewerId).map((item) => item.itemId),
  );
  return visibleConversations(model, viewerId).flatMap((conversation) => {
    const latest = latestUnreadFromOthers(model, conversation, viewerId);
    const pick = messagesOf(model, conversation.id).filter(
      (item) => item.id === latest?.id || (item.authorId !== viewerId && read.has(messageInboxId(item.id))),
    );
    const view = threadView(model, conversation, viewerId);
    return pick.map<InboxItem>((item) => ({
      id: messageInboxId(item.id),
      kind: INBOX_KINDS.NEW_MESSAGE,
      at: item.createdAt,
      href: threadHref(conversation, viewerId),
      subject: personName(model, item.authorId),
      context: conversation.kind === CONVERSATION_KINDS.CLASS ? view.name : view.context,
      detail: conversation.kind,
    }));
  });
}
