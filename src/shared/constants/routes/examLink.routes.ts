/** The public address of a round: anyone with it may take the exam, signed in or not. */
export const EXAM_LINK_ROUTES = {
  root: "/t",
  exam: (code: string) => `/t/${encodeURIComponent(code)}`,
  /** The exam page of the round: no site header or footer, answering only. */
  take: (code: string) => `/t/${encodeURIComponent(code)}/take`,
} as const;
