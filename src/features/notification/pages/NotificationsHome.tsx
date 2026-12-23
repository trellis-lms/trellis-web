"use client";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { isInboxMocked } from "@/mocks/domains";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import { useOptionalAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { InboxPage } from "./InboxPage";

// Only one of the two is ever shown, so each loads on its own.
const NotificationListPage = dynamic(() =>
  import("./NotificationListPage").then((mod) => mod.NotificationListPage),
);

const IS_MOCKED = isInboxMocked();
const ANNOUNCEMENTS_QUERY = new URLSearchParams(NOTIFICATION_ROUTES.announcements.split("?")[1]);

/**
 * `/notifications` for a student: their inbox, with the posted notices one link away. While the
 * inbox is mocked it needs the sample store, and shows the notices where that is not mounted.
 */
export function NotificationsHome() {
  const preview = useOptionalInstructorPreview(),
    runtime = useOptionalAssessmentRuntime(),
    search = useSearchParams();
  const wantsNotices = [...ANNOUNCEMENTS_QUERY].every(([key, value]) => search.get(key) === value);
  const hasInbox = IS_MOCKED ? Boolean(preview && runtime) : !wantsNotices;
  return hasInbox ? <InboxPage area={AREA_IDS.LEARNER} /> : <NotificationListPage />;
}
