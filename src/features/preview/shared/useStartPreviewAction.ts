"use client";

import {
  courseScope,
  PREVIEW_AUDIENCES,
  PREVIEW_CONTENT_VERSIONS,
  PREVIEW_RESOURCE_TYPES,
} from "@/entities/preview/preview.constants";
import { usePreviewCapability, useStartPreview } from "@/entities/preview/preview.queries";
import { useRouter } from "@/i18n/navigation";
import { PREVIEW_ROUTES } from "@/shared/constants/routes/preview.routes";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";

/**
 * Starts a learner preview of one course, then opens it. `canPreview` is what the backend's
 * capabilities say, so the entry points show only for someone who may use them; hiding is only UX.
 * The failure is returned, not toasted: `useApiErrorHandler` would pull the toast code into every page.
 */
export function useStartPreviewAction(courseCode: string) {
  const router = useRouter();
  const { canPreview, courseId } = usePreviewCapability(courseCode);
  const mutation = useStartPreview();
  const attempt = useAttemptKey(courseId ? courseScope(courseId) : "", "preview");

  const start = () => {
    if (!courseId) return;
    mutation.mutate(
      {
        request: {
          audience: PREVIEW_AUDIENCES.LEARNER,
          // An instructor checks the course as it is now, drafts included; PUBLISHED shows nothing before launch.
          contentVersion: PREVIEW_CONTENT_VERSIONS.DRAFT,
          resourceType: PREVIEW_RESOURCE_TYPES.COURSE,
          resourceId: courseId,
        },
        idempotencyKey: attempt.current(),
      },
      {
        onSuccess: (preview) => {
          attempt.settle(true);
          router.push(PREVIEW_ROUTES.preview(preview.id, courseCode));
        },
        onError: (error) => attempt.settle(!isOutcomeUnknown(error)),
      },
    );
  };

  return {
    canPreview: canPreview && Boolean(courseId),
    start,
    isStarting: mutation.isPending,
    error: mutation.error,
  };
}
