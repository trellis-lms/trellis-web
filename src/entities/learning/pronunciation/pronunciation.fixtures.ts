import { LEARNER_COURSE_SLUGS as C } from "../preview/learnerPreview.constants";
import type { PronunciationPrompt } from "./pronunciation.types";
/** Text-only samples. Audio capture and provider feedback require a later approved contract. */
export const PRONUNCIATION_PROMPTS: readonly PronunciationPrompt[] = [
  {
    id: "weekend-speaking",
    courseSlug: C.CHINESE,
    lessonId: "numbers-dates",
    sourceId: "source-weekend",
    text: "我周末通常去图书馆。",
    reference: "Wǒ zhōumò tōngcháng qù túshūguǎn.",
    focus: "图书馆 · túshūguǎn",
  },
  {
    id: "greeting-speaking",
    courseSlug: C.CHINESE,
    lessonId: "greetings",
    sourceId: "source-greetings",
    text: "您好！",
    reference: "Nín hǎo!",
    focus: "您好 · Nín hǎo",
  },
  {
    id: "meeting-speaking",
    courseSlug: C.RESEARCH,
    lessonId: "meeting-summary",
    sourceId: "source-meeting",
    text: "下周我们再见面。",
    reference: "Xià zhōu wǒmen zài jiànmiàn.",
    focus: "再见面 · zài jiànmiàn",
  },
];
