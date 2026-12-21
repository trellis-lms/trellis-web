export const EXAM_LINK_AVAILABILITY = { NOT_YET: "notYet", OPEN: "open", CLOSED: "closed" } as const;
export const EXAM_LINK_LIMITS = { NAME: 80, EMAIL: 120 } as const;
/** The guest's id, name and email live in this browser, one record per link, so a return visit is the same taker. */
export const EXAM_LINK_GUEST_STORAGE_PREFIX = "trellis.examLink.guest.";
export const EXAM_LINK_GUEST_ID_PREFIX = "guest-";
export const EXAM_LINK_LEARNER_PREFIX = "link:";
