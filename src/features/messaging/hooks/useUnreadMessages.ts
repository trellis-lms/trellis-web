"use client";

import { totalUnread } from "@/entities/messaging/messaging.selectors";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";

/** Unread messages for whoever the area is for; 0 where there is no sample store (admin, real backend). */
export function useUnreadMessages(area: AreaId): number {
  const preview = useOptionalInstructorPreview();
  if (!preview) return 0;
  if (area === AREA_IDS.INSTRUCTOR) return totalUnread(preview.model, preview.userId);
  if (area === AREA_IDS.LEARNER) return totalUnread(preview.model, preview.learnerIdentity.id);
  return 0;
}
