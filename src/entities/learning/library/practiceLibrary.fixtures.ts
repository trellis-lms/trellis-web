/** Review vocabulary samples; replace with the learner-owned library contract at integration. */
import { SAVED_KINDS as K } from "./library.types";
import { COURSE_LANGUAGES as L } from "../learning.constants";
import { LEARNER_IDENTITIES as ACTOR, LEARNER_NOW } from "../preview/learnerPreview.constants";
import type { PracticeCandidate, PracticeEntry } from "./practiceLibrary.types";
export const PRACTICE_CANDIDATES: readonly PracticeCandidate[] = [
  {
    identity: "weekend",
    kind: K.VOCABULARY,
    term: "周末",
    meaning: "Weekend",
    sourceCourse: "Chinese I: Foundations",
    sourceLesson: "Numbers and dates",
    sourceId: "source-weekend",
    language: L.CHINESE,
    example: "我周末通常去图书馆。",
  },
  {
    identity: "habit",
    kind: K.GRAMMAR,
    term: "通常 + verb",
    meaning: "Usually; describe a habit",
    sourceCourse: "Chinese I: Foundations",
    sourceLesson: "Numbers and dates",
    sourceId: "source-weekend",
    language: L.CHINESE,
    example: "我通常早上学习。",
  },
  {
    identity: "hello",
    kind: K.VOCABULARY,
    term: "你好",
    meaning: "Hello",
    sourceCourse: "Chinese I: Foundations",
    sourceLesson: "Everyday greetings",
    sourceId: "source-greetings",
    language: L.CHINESE,
    example: "你好！很高兴认识你。",
  },
  {
    identity: "resources",
    kind: K.LESSON,
    term: "Tools & Learning Resources",
    meaning: "Build a small daily review habit",
    sourceCourse: "English for Everyday Communication",
    sourceLesson: "Tools & Learning Resources",
    sourceId: "source-tools",
    language: L.ENGLISH,
    example: "Review a little each day.",
  },
  {
    identity: "meeting",
    kind: K.VOCABULARY,
    term: "资料",
    meaning: "Materials / information",
    sourceCourse: "Business Chinese",
    sourceLesson: "A short meeting summary",
    sourceId: "source-meeting",
    language: L.CHINESE,
    example: "我们决定先整理资料。",
  },
];
export function createPracticeLibrary(): PracticeEntry[] {
  return PRACTICE_CANDIDATES.filter((item) => ["weekend", "habit", "meeting"].includes(item.identity)).map(
    (item) => ({
      ...item,
      id: `saved-${item.identity}`,
      ownerId: item.identity === "meeting" ? ACTOR.otherLearner.id : ACTOR.learner.id,
      savedAt: "2026-12-01T02:00:00.000Z",
      personalNote: "",
      dueAt: LEARNER_NOW,
      revision: 1,
    }),
  );
}
