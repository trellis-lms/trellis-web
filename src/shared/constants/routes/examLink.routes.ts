/** The public address of a round: anyone with it may take the exam, signed in or not. */
export const EXAM_LINK_ROUTES = {
  exam: (code: string) => `/t/${encodeURIComponent(code)}`,
} as const;
