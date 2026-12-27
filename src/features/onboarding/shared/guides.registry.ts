import { GUIDE_KEYS, GUIDE_ROLES, type GuideKey, type GuideRole } from "@/entities/guides/guides.constants";
import { useHasReviewed } from "@/features/learning/hooks/useHasReviewed";
import { useIsStudentStartDone } from "@/features/learning/hooks/useStudentStartProgress";
import { useIsTeacherStartDone } from "@/features/learning/hooks/useTeacherStartProgress";

export const GUIDE_KINDS = { START: "start", WELCOME: "welcome", TOUR: "tour", PAGE: "page" } as const;
export type GuideKind = (typeof GUIDE_KINDS)[keyof typeof GUIDE_KINDS];

export type GuideEntry = {
  role: GuideRole;
  /** Stored by the server, and the key of the guide's name and description in the messages. */
  key: GuideKey;
  kind: GuideKind;
  /**
   * For a guide that no longer shows by itself once its work is done: whether that happened. A hook, called by
   * the settings row that shows this entry.
   */
  useIsDone?: (isAsked: boolean) => boolean | undefined;
};

/** Every guide there is, in the order settings lists them. A new guide adds one entry here. */
export const GUIDES: readonly GuideEntry[] = [
  {
    role: GUIDE_ROLES.STUDENT,
    key: GUIDE_KEYS.START,
    kind: GUIDE_KINDS.START,
    useIsDone: useIsStudentStartDone,
  },
  { role: GUIDE_ROLES.STUDENT, key: GUIDE_KEYS.WELCOME, kind: GUIDE_KINDS.WELCOME },
  { role: GUIDE_ROLES.STUDENT, key: GUIDE_KEYS.TOUR, kind: GUIDE_KINDS.TOUR },
  { role: GUIDE_ROLES.STUDENT, key: GUIDE_KEYS.REVIEW, kind: GUIDE_KINDS.PAGE, useIsDone: useHasReviewed },
  {
    role: GUIDE_ROLES.TEACHER,
    key: GUIDE_KEYS.START,
    kind: GUIDE_KINDS.START,
    useIsDone: useIsTeacherStartDone,
  },
  { role: GUIDE_ROLES.TEACHER, key: GUIDE_KEYS.WELCOME, kind: GUIDE_KINDS.WELCOME },
  { role: GUIDE_ROLES.TEACHER, key: GUIDE_KEYS.TOUR, kind: GUIDE_KINDS.TOUR },
];
