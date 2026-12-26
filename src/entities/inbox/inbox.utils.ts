import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { INBOX_KINDS, type InboxKind } from "@/entities/instructor/inbox/inbox.constants";
import { INBOX_BACKEND_KINDS, INBOX_COUNT_CAP } from "./inbox.constants";
import type { InboxEntry, InboxItemDto, InboxUnreadCount } from "./inbox.types";

/** Where an item points. The web owns its routes, so the API sends only a target type and id. */
function targetHref(item: InboxItemDto, kind: InboxKind, fallbackHref: string): string {
  if (kind === INBOX_KINDS.OTHER) return fallbackHref;
  // What was cancelled can no longer be opened; the list is where the student looks next.
  if (kind === INBOX_KINDS.ASSIGNMENT_CANCELLED) return LEARNING_ROUTES.assignments;
  switch (item.targetType) {
    case "CLASS":
      return STUDIO_ROUTES.studioCohort(item.targetId);
    case "EXAM_ROUND":
      return LEARNING_ROUTES.assignment(item.targetId);
    case "VIDEO_ASSIGNMENT":
      return LEARNING_ROUTES.videoAssignment(item.targetId);
    case "CLASS_POST":
      return LEARNING_ROUTES.classPost(item.targetId);
    case "LIVE_CHALLENGE":
      return LEARNING_ROUTES.liveChallenge(item.targetId);
    case "EXAM_ATTEMPT":
      // The same target is the student's released result and the paper their teacher marks.
      return kind === INBOX_KINDS.HAND_IN
        ? STUDIO_ROUTES.studioPaper(item.targetId)
        : LEARNING_ROUTES.result(item.targetId);
    default:
      return fallbackHref;
  }
}

/** A newer backend may send kinds or targets this build does not know: they show as a generic item. */
export function toInboxEntry(item: InboxItemDto, fallbackHref: string): InboxEntry {
  const known: Partial<Record<string, InboxKind>> = INBOX_BACKEND_KINDS;
  const kind = known[item.kind] ?? INBOX_KINDS.OTHER;
  return {
    id: item.id,
    kind,
    at: item.occurredAt,
    href: targetHref(item, kind, fallbackHref),
    subject: item.subject,
    context: item.context ?? undefined,
    note: item.note ?? undefined,
    isUnread: !item.readAt,
  };
}

export function isOverInboxCap({ count, hasMore }: InboxUnreadCount): boolean {
  return hasMore || count > INBOX_COUNT_CAP;
}

/** What the bell and the filter print for the unread count; null when there is nothing unread. */
export function unreadLabel(unread: InboxUnreadCount): string | null {
  if (isOverInboxCap(unread)) return `${INBOX_COUNT_CAP}+`;
  return unread.count > 0 ? String(unread.count) : null;
}
