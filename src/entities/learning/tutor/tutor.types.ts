import type {
  TUTOR_PROMPTS,
  TUTOR_MODES,
  TUTOR_STATES,
  TUTOR_ACTIONS,
  TUTOR_REPORT_REASONS,
  TUTOR_FEEDBACK,
} from "./tutor.constants";
export type TutorPrompt = (typeof TUTOR_PROMPTS)[keyof typeof TUTOR_PROMPTS];
export type TutorMode = (typeof TUTOR_MODES)[keyof typeof TUTOR_MODES];
export type TutorReportReason = (typeof TUTOR_REPORT_REASONS)[number];
export type TutorFeedback = (typeof TUTOR_FEEDBACK)[keyof typeof TUTOR_FEEDBACK];
export type TutorExchange = {
  conversationId: string;
  id: string;
  ownerId: string;
  courseSlug: string;
  lessonId: string;
  version: string;
  question: string;
  prompt: TutorPrompt;
  answer: string;
  sourceIds: string[];
  state: (typeof TUTOR_STATES)[keyof typeof TUTOR_STATES];
  at: string;
  retained: boolean;
  feedback: TutorFeedback | null;
};
export type TutorReport = {
  id: string;
  ownerId: string;
  exchangeId: string;
  reason: TutorReportReason;
  note: string;
  at: string;
  sourceVersions: { id: string; version: string }[];
};
export type TutorCommand =
  | {
      kind: typeof TUTOR_ACTIONS.ASK;
      requestId: string;
      courseSlug: string;
      lessonId: string;
      prompt: TutorPrompt;
      question: string;
      mode: TutorMode;
    }
  | { kind: typeof TUTOR_ACTIONS.FEEDBACK; exchangeId: string; value: TutorFeedback }
  | { kind: typeof TUTOR_ACTIONS.REPORT; exchangeId: string; reason: TutorReportReason; note: string }
  | { kind: typeof TUTOR_ACTIONS.CLEAR; courseSlug: string; lessonId: string };
