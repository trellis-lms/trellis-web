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
  tutorConversation: (id: string) => `/learner-preview/tutor/${encodeURIComponent(id)}`,
  pronunciation: "/learner-preview/pronunciation",
  pronunciationAttempt: (id: string) => `/learner-preview/pronunciation/${encodeURIComponent(id)}`,
  settings: "/learner-preview/settings",
  privacyRequest: (id: string) => `/learner-preview/settings/privacy/requests/${encodeURIComponent(id)}`,
  skill: (id: string) => `/learner-preview/progress/${encodeURIComponent(id)}`,
  tutorLesson: (slug: string, id: string) =>
    `/learner-preview/tutor?course=${encodeURIComponent(slug)}&lesson=${encodeURIComponent(id)}`,
  pronunciationPrompt: (id: string) => `/learner-preview/pronunciation?prompt=${encodeURIComponent(id)}`,
  privacy: "/learner-preview/settings/privacy",
} as const;
