export const STUDY_PACK_ROUTES = {
  learning: "/learner-preview/study-packs",
  teaching: "/studio/study-packs",
  sharedRoot: "/study-packs/shared",
  shared: (token: string) => `/study-packs/shared/${encodeURIComponent(token)}`,
} as const;
