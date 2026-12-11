import type {
  PRONUNCIATION_MODES,
  PRONUNCIATION_ACTIONS,
  PRONUNCIATION_FOCUS,
} from "./pronunciation.constants";
export type PronunciationMode = (typeof PRONUNCIATION_MODES)[keyof typeof PRONUNCIATION_MODES];
export type PronunciationFocus = (typeof PRONUNCIATION_FOCUS)[number];
export type PronunciationPrompt = {
  id: string;
  courseSlug: string;
  lessonId: string;
  sourceId: string;
  text: string;
  reference: string;
  focus: string;
};
export type PronunciationAttempt = {
  id: string;
  ownerId: string;
  promptId: string;
  at: string;
  mode: PronunciationMode;
  focus: PronunciationFocus;
  previousId: string | null;
};
export type PronunciationCommand =
  | {
      kind: typeof PRONUNCIATION_ACTIONS.SUBMIT;
      requestId: string;
      promptId: string;
      mode: PronunciationMode;
      focus: PronunciationFocus;
      previousId: string | null;
    }
  | { kind: typeof PRONUNCIATION_ACTIONS.REMOVE; id: string };
