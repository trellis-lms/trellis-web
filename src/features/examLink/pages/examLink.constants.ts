/** Which page of a round the link serves: the summary with the start button, or the exam page. */
export const EXAM_LINK_SCREENS = { SUMMARY: "summary", TAKE: "take" } as const;
export type ExamLinkScreen = (typeof EXAM_LINK_SCREENS)[keyof typeof EXAM_LINK_SCREENS];
