import type { QuestionPayload } from "@/entities/learning/assessment/question.types";
import type {
  EXAM_BANK_ISSUES,
  EXAM_ISSUES,
  EXAM_KEYWORD_SETS,
  EXAM_QUESTION_TYPES,
  EXAM_TOKEN_TONES,
} from "./examText.constants";

export type ExamQuestionType = (typeof EXAM_QUESTION_TYPES)[keyof typeof EXAM_QUESTION_TYPES];
export type ExamIssueCode = (typeof EXAM_ISSUES)[keyof typeof EXAM_ISSUES];
export type ExamTokenTone = (typeof EXAM_TOKEN_TONES)[keyof typeof EXAM_TOKEN_TONES];
export type ExamKeywordLocale = keyof typeof EXAM_KEYWORD_SETS;
export type ExamChoiceKind = "letter" | "statement";

export type ExamChoice = { letter: string; text: string; isCorrect: boolean };

/** One question as parsed from the text. Lines are 0-based and inclusive. */
export type ExamQuestion = {
  key: string;
  index: number;
  number: number;
  points: number;
  prompt: string;
  type: ExamQuestionType | null;
  choiceKind: ExamChoiceKind | null;
  choices: ExamChoice[];
  answer: string | null;
  explanation: string | null;
  keywords: ExamKeywordLocale;
  sectionIndex: number;
  startLine: number;
  endLine: number;
  issues: ExamIssue[];
};

export type ExamSection = {
  index: number;
  title: string | null;
  line: number | null;
  questions: ExamQuestion[];
  points: number;
};

/** One problem; a cause that spreads over neighbouring lines is one issue from `line` to `endLine`. */
export type ExamIssue = {
  code: ExamIssueCode;
  line: number;
  endLine: number;
  questionKey: string | null;
};

export type ExamDraft = {
  sections: ExamSection[];
  questions: ExamQuestion[];
  issues: ExamIssue[];
  totalPoints: number;
  lineCount: number;
};

export type ExamToken = { text: string; tone: ExamTokenTone };

export type ExamInfo = { durationMinutes: number; attempts: number; subject: string };

export type ExamBankEntry = {
  id: string;
  bankId: string;
  bank: string;
  topic: string;
  question: ExamQuestion;
};

export type ExamBankIssueCode = (typeof EXAM_BANK_ISSUES)[keyof typeof EXAM_BANK_ISSUES];
export type ExamBankIssue = { questionKey: string; number: number; code: ExamBankIssueCode };
export type ExamBankMapping = {
  items: { question: ExamQuestion; payload: QuestionPayload }[];
  issues: ExamBankIssue[];
};
