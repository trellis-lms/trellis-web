import type { EXAM_LINK_AVAILABILITY } from "./examLink.constants";
export type ExamLinkAvailability = (typeof EXAM_LINK_AVAILABILITY)[keyof typeof EXAM_LINK_AVAILABILITY];
/** A guest has no account: the id is generated in the browser and identifies the taker on this link. */
export type ExamLinkGuest = { id: string; name: string; email: string };
/** Who is taking the exam from the link: a signed-in person (member id) or a guest. */
export type ExamLinkTaker = { userId: string; name: string; email?: string; guest: boolean };
