export const LEARNER_PREVIEW_ROUTES = {
  courses: "/learner-preview/courses",
  home: "/learner-preview",
  course: (slug: string) => `/learner-preview/courses/${encodeURIComponent(slug)}`,
  lesson: (slug: string, id: string) =>
    `/learner-preview/courses/${encodeURIComponent(slug)}?lesson=${encodeURIComponent(id)}`,
  library: "/learner-preview/library",
  libraryItem: (id: string) => `/learner-preview/library/${encodeURIComponent(id)}`,
  review: "/learner-preview/review",
  studyPlan: "/learner-preview/study-plan",
  progress: "/learner-preview/progress",
  tutor: "/learner-preview/tutor",
  pronunciation: "/learner-preview/pronunciation",
  settings: "/learner-preview/settings",
  privacy: "/learner-preview/settings/privacy",
} as const;
