export const CLASSROOM_ROUTES = {
  teaching: "/studio/classroom",
  learning: "/learner-preview/classroom",
  teachingSession: (id: string) => `/studio/classroom?session=${encodeURIComponent(id)}`,
} as const;
