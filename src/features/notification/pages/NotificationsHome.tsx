"use client";
import dynamic from "next/dynamic";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import { useOptionalAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";

// Only one of the two is ever shown, so each loads on its own.
const NotificationListPage = dynamic(() =>
  import("./NotificationListPage").then((mod) => mod.NotificationListPage),
);

// The inbox derives its items from the whole sample store; it loads only where that store is mounted.
const InboxPage = dynamic(() => import("./InboxPage").then((mod) => mod.InboxPage), { ssr: false });

/**
 * `/notifications` for a student: the inbox where the sample store is mounted; with the real
 * backend, the published notices it serves until the backend has per-user inbox items.
 */
export function NotificationsHome() {
  const preview = useOptionalInstructorPreview(),
    runtime = useOptionalAssessmentRuntime();
  return preview && runtime ? <InboxPage area={AREA_IDS.LEARNER} /> : <NotificationListPage />;
}
