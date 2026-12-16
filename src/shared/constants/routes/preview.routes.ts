/** The learner preview under /preview (an instructor looking at their course as a learner would). */
export const PREVIEW_COURSE_QUERY = "course";

export const PREVIEW_ROUTES = {
  /** The course code rides in the query, so a refresh or a shared tab lands on the same course. */
  preview: (previewId: string, courseCode: string) =>
    `/preview/${encodeURIComponent(previewId)}?${PREVIEW_COURSE_QUERY}=${encodeURIComponent(courseCode)}`,
} as const;
