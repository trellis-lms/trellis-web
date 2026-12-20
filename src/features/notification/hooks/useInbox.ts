"use client";
import { learnerMemberId } from "@/entities/learning/preview/learnerPreview.constants";
import { learnerResults, learnerRounds } from "@/entities/learning/assessment/learnerRounds.selectors";
import { learnerVideoRounds } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { studentInbox, teacherInbox, unreadIds } from "@/entities/instructor/inbox/inbox.selectors";
import type { InboxItem } from "@/entities/instructor/inbox/inbox.types";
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
    runtime = useOptionalAssessmentRuntime();
  if (!preview) return null;
  const now = preview.classNow;
  if (area === AREA_IDS.INSTRUCTOR) {
    const items = teacherInbox(preview.model, preview.userId, now);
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
  const items = studentInbox(preview.model, recipientId, rounds, learnerResults(runtime.deliveries), now);
  return {
    items,
    unread: unreadIds(items, preview.model.inboxReads, recipientId),
    markRead: (ids) => preview.markInboxRead(recipientId, ids),
  };
}
