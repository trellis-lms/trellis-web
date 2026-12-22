"use client";
import { learnerMemberId } from "@/entities/learning/preview/learnerPreview.constants";
import { learnerResults, learnerRounds } from "@/entities/learning/assessment/learnerRounds.selectors";
import { learnerVideoRounds } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { studentInbox, teacherInbox, unreadIds } from "@/entities/instructor/inbox/inbox.selectors";
import type { InboxItem } from "@/entities/instructor/inbox/inbox.types";
import { INBOX_KINDS, INBOX_NOTICES } from "@/entities/instructor/inbox/inbox.constants";
import { NOTIFICATION_STATUSES } from "@/entities/notification/notification.constants";
import { useNotifications } from "@/entities/notification/notification.queries";
import type { NotificationListItem } from "@/entities/notification/notification.types";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { useOptionalAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";

export type Inbox = {
  items: readonly InboxItem[];
  unread: ReadonlySet<string>;
  markRead: (itemIds: readonly string[]) => void;
};

/**
 * The inbox of whoever the area is for: the teacher in the teaching area, the student in the
 * learning area. `null` where there is none (admin, or no sample store in real-backend mode).
 */
export function useInbox(area: AreaId): Inbox | null {
  const preview = useOptionalInstructorPreview(),
    runtime = useOptionalAssessmentRuntime(),
    notices = useNotifications({ first: INBOX_NOTICES });
  if (!preview) return null;
  const now = preview.classNow;
  // Posted notices come from the notice service, not the class store; the server already left out
  // the ones this reader may not see. Read marks still live with the rest of the inbox.
  const posted = (notices.data?.pages ?? [])
    .flatMap((page) => page.items)
    .flatMap((notice) => noticeItem(notice, now));
  const withNotices = (items: readonly InboxItem[]) =>
    [...items, ...posted].toSorted((a, b) => b.at.localeCompare(a.at));
  if (area === AREA_IDS.INSTRUCTOR) {
    const items = withNotices(teacherInbox(preview.model, preview.userId, now));
    return {
      items,
      unread: unreadIds(items, preview.model.inboxReads, preview.userId),
      markRead: (ids) => preview.markInboxRead(preview.userId, ids),
    };
  }
  if (area !== AREA_IDS.LEARNER || !runtime) return null;
  const recipientId = learnerMemberId(preview.learnerIdentity.id);
  const rounds = [
    ...learnerRounds(runtime.deliveries, now),
    ...learnerVideoRounds(preview.model, preview.learnerIdentity.id, now),
  ];
  const items = withNotices(
    studentInbox(preview.model, recipientId, rounds, learnerResults(runtime.deliveries), now),
  );
  return {
    items,
    unread: unreadIds(items, preview.model.inboxReads, recipientId),
    markRead: (ids) => preview.markInboxRead(recipientId, ids),
  };
}

/**
 * The sample's classes run on their own clock while notices carry real dates, so a notice is never
 * placed after the reader's "now": it would read "just now" and sort above everything else.
 */
function noticeItem(notice: NotificationListItem, now: string): InboxItem[] {
  if (notice.status !== NOTIFICATION_STATUSES.PUBLISHED || !notice.publishedAt) return [];
  const at = Date.parse(notice.publishedAt) > Date.parse(now) ? now : notice.publishedAt;
  return [
    {
      id: `${INBOX_KINDS.NOTICE}:${notice.code}`,
      kind: INBOX_KINDS.NOTICE,
      at,
      href: NOTIFICATION_ROUTES.notificationDetail(notice.code),
      subject: notice.title,
    },
  ];
}
