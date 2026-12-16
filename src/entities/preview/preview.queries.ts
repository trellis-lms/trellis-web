"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCourse } from "@/entities/course/course.queries";
import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import { previewApi } from "./preview.api";
import { courseScope, PREVIEW_CAPABILITY, PREVIEW_QUERY_ROOT } from "./preview.constants";
import type { StartPreviewRequest } from "./preview.types";

/**
 * Own key root per preview: invalidating or clearing one preview never touches the learner's
 * own `/learn` caches, and nothing read under a lens can land in them.
 */
export const previewKeys = (previewId: string) => ({
  all: [PREVIEW_QUERY_ROOT, previewId] as const,
  session: () => [PREVIEW_QUERY_ROOT, previewId, "session"] as const,
  course: (code: string) => [PREVIEW_QUERY_ROOT, previewId, "course", code] as const,
});

/** Entry-point keys live beside, not under, a preview id: they exist before any preview does. */
export const previewCapabilityKey = (scope: string) => [PREVIEW_QUERY_ROOT, "capability", scope] as const;

export function usePreviewSession(previewId: string) {
  return useQuery({
    queryKey: previewKeys(previewId).session(),
    queryFn: ({ signal }) => previewApi.get(previewId, signal),
    retry: false,
  });
}

export function usePreviewCourse(previewId: string, code: string) {
  return useQuery({
    queryKey: previewKeys(previewId).course(code),
    queryFn: ({ signal }) => previewApi.learnerCourse(previewId, code, signal),
    // A lens that answered 410 or 404 will not recover by asking again.
    retry: false,
  });
}

/** Whether the caller may preview this course, and the course id the capability was read at. */
export function usePreviewCapability(courseCode: string) {
  const course = useCourse(courseCode);
  const courseId = course.data?.id;
  const scope = courseId ? courseScope(courseId) : "";
  const capabilities = useQuery({
    queryKey: previewCapabilityKey(scope),
    queryFn: ({ signal }) => previewApi.capabilities(scope, signal),
    enabled: Boolean(courseId),
  });
  return {
    courseId,
    canPreview: capabilities.data?.permissions.includes(PREVIEW_CAPABILITY) ?? false,
  };
}

export function useStartPreview() {
  return useMutation({
    mutationFn: ({ request, idempotencyKey }: { request: StartPreviewRequest; idempotencyKey: string }) =>
      previewApi.start(request, idempotencyKey),
  });
}

export function useEndPreview(previewId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => previewApi.end(previewId),
    onSettled: () => queryClient.removeQueries({ queryKey: previewKeys(previewId).all }),
  });
}

/** True when the backend says the preview is over (ended, expired, or never yours to use). */
export function isPreviewEnded(error: unknown): boolean {
  return error instanceof ApiError && error.status === HTTP_STATUS.GONE;
}
