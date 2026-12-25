"use client";
import type { StartGuideRole } from "@/entities/instructor/model/startGuide.preview";

import type {
  SaveSelfStudySetCommand,
  SelfStudyRunCommand,
} from "@/entities/learning/selfStudy/selfStudy.types";
import type {
  CardEdit,
  ReviewAction,
  ReviewAnswerCommand,
  SentenceCardSettings,
  WordTopic,
} from "@/entities/learning/review/review.types";
import type {
  PracticeSentence,
  RecordAttemptCommand,
} from "@/entities/learning/videoPractice/videoPractice.types";
import type { SessionCommand } from "@/entities/instructor/sessions/assessmentSession.types";

import { createContext, useContext } from "react";
import type {
  InstructorModel,
  InstructorPersona,
  InstructorResult,
} from "@/entities/instructor/model/instructor.types";
import type {
  GradingDraft,
  GradingCommand,
  GradingResult,
  GradingSubmission,
} from "@/entities/instructor/grading/grading.types";
import type { ClassPostCommand } from "@/entities/instructor/classPosts/classPosts.preview";
import type { PersonalClassCommand } from "@/entities/instructor/groups/teachingGroups.types";
import type {
  VideoLessonCommand,
  VideoProgressCommand,
} from "@/entities/instructor/videoLessons/videoLessons.types";
import type {
  AuthoredQuestion,
  AuthoredRevision,
  QuestionCommand,
  QuestionFormDraft,
  QuestionResult,
} from "@/entities/instructor/questions/questionAuthoring.types";
import type { ReviewGameRunCommand } from "@/entities/learning/assessment/reviewGames.types";
import type { MistakeRetryCommand } from "@/entities/learning/mistakes/mistakes.types";
import type { SaveExamCommand, SaveExamResult } from "@/entities/learning/examText/examText.preview";
import type {
  CopyExamQuestionsCommand,
  CopyExamQuestionsResult,
  DefinitionCommand,
} from "@/entities/learning/assessment/assessmentDefinition.types";
import type { ContentArea, BankCommand } from "@/entities/instructor/questions/questionBank.types";
import type { InstructorActor } from "@/entities/instructor/model/instructor.types";
import type { CreateQuestionBank } from "@/entities/instructor/questions/questionBank.types";
import type { ExamLinkJoinResult } from "@/entities/learning/assessment/examLink.preview";
import type { ChatCommand, ChatResult } from "@/entities/messaging/messaging.types";
import type { ImportCommand, ImportResult } from "@/entities/learning/contentImport/contentImport.types";
export type InstructorContextValue = {
  contentGeneration: (area: ContentArea) => string;
  importContent: (command: ImportCommand, generation: string, area: ContentArea) => Promise<ImportResult>;
  publishDefinition: (command: DefinitionCommand, generation: number) => InstructorResult;
  saveExam: (command: SaveExamCommand, generation: number) => SaveExamResult;
  copyExamQuestions: (command: CopyExamQuestionsCommand, generation: number) => CopyExamQuestionsResult;
  /** The teacher's write on an exam's key terms: add, edit or delete one. Never a new exam revision. */
  userId: string;
  classNow: string;
  selectedBanks: Record<ContentArea, string>;
  selectQuestionBank: (bankId: string, area?: ContentArea) => void;
  contentActor: (area?: ContentArea) => InstructorActor;
  applyBank: (command: BankCommand, generation: number, area?: ContentArea) => InstructorResult;
  createQuestionBank: (
    command: CreateQuestionBank,
    generation: number,
    area?: ContentArea,
  ) => InstructorResult;
  learnerIdentity: { id: string; name: string };
  /** Marks inbox items read for the viewer whose inbox they are (teacher user id or student member id). */
  markInboxRead: (recipientId: string, itemIds: readonly string[]) => void;
  /** One message command from one person on the shared store: the teacher and the students read the same threads. */
  applyChat: (command: ChatCommand, viewerId: string) => ChatResult;
  joinPersonalClass: (code: string) => InstructorResult;
  /** Seats the signed-in person on the round an exam link opens, whether or not they are in its class. */
  joinExamLink: (code: string) => ExamLinkJoinResult;
  applyPersonalClass: (command: PersonalClassCommand, generation: number) => InstructorResult;
  applyClassPost: (command: ClassPostCommand, generation: number) => InstructorResult;
  applyVideoLesson: (command: VideoLessonCommand, generation: number) => InstructorResult;
  /** The signed-in student's work on a video lesson of one of their classes. */
  recordVideoProgress: (command: VideoProgressCommand) => InstructorResult;
  /** Records one answer on a card of the signed-in student, with the schedule the session computed. */
  answerReview: (command: ReviewAnswerCommand) => InstructorResult;
  /** Takes back the student's last answer. */
  undoReview: (clientReviewId: string) => InstructorResult;
  /** Suspend, resume, bury, reset or delete one card of the signed-in student. */
  actOnCard: (cardId: string, action: ReviewAction) => InstructorResult;
  /** The same action on several cards of the signed-in student (the word list's bulk bar). */
  actOnCards: (cardIds: readonly string[], action: ReviewAction) => InstructorResult;
  moveCards: (cardIds: readonly string[], deckId: string) => InstructorResult;
  setCardsTopic: (cardIds: readonly string[], topic: WordTopic | null) => InstructorResult;
  /** The student's own meaning and note on a card. */
  editCard: (cardId: string, edit: CardEdit) => InstructorResult;
  /** Records one sentence exercise of the signed-in student; a missed sentence may become a card. */
  recordExercise: (command: RecordAttemptCommand) => InstructorResult;
  /** Makes or takes back the card of a sentence the student saves or un-saves. */
  setSentenceSaved: (sentence: PracticeSentence, saved: boolean) => void;
  saveSentenceSettings: (settings: Omit<SentenceCardSettings, "learnerId">) => InstructorResult;
  /** Remembers that the signed-in student has seen the first-visit guide of Review. */
  markReviewGuideSeen: () => void;
  /** Records a finished race on a released paper, as the signed-in student. */
  recordReviewGame: (command: ReviewGameRunCommand) => InstructorResult;
  /** Grades and records one answer given again from the mistakes notebook. */
  retryMistake: (command: MistakeRetryCommand) => InstructorResult;
  saveSelfStudySet: (command: SaveSelfStudySetCommand) => InstructorResult;
  deleteSelfStudySet: (setId: string) => InstructorResult;
  recordSelfStudyRun: (command: SelfStudyRunCommand) => InstructorResult;
  applySession: (command: SessionCommand, generation: number) => Promise<InstructorResult>;
  model: InstructorModel;
  persona: InstructorPersona;
  reset: () => void;
  /** Empties the sample, so the screens show what a brand-new teacher and student see. */
  startBlank: () => void;
  /** Hides the home's getting-started card for the signed-in person in that role. */
  hideStartGuide: (role: StartGuideRole) => void;
  markWelcomeSeen: (role: StartGuideRole) => void;
  generation: number;
  questionDraft: (question: AuthoredQuestion, revision: AuthoredRevision) => QuestionFormDraft;
  newQuestionDraft: (area?: ContentArea) => QuestionFormDraft;
  updateQuestionDraft: (key: string, value: QuestionFormDraft, area?: ContentArea) => void;
  reviewQuestionDraft: (key: string, expectedRevision: number) => void;
  selectedQuestionRevision: (question: AuthoredQuestion) => string;
  selectQuestionRevision: (question: AuthoredQuestion, id: string) => void;
  applyQuestion: (command: QuestionCommand, generation: number, area?: ContentArea) => QuestionResult;
  gradingDraftFor: (submission: GradingSubmission) => GradingDraft;
  updateGradingDraft: (submissionId: string, draft: GradingDraft) => void;
  savedGradingFeedback: Record<string, string>;
  saveGradingFeedback: (submissionId: string) => void;
  applyGrading: (command: GradingCommand, generation: number) => GradingResult;
  reviewGradingDraft: (submissionId: string) => void;
};
export const InstructorContext = createContext<InstructorContextValue | null>(null);
export function useOptionalInstructorPreview(): InstructorContextValue | null {
  return useContext(InstructorContext);
}
export function useInstructorPreview(): InstructorContextValue {
  const context = useOptionalInstructorPreview();
  if (!context) {
    throw new Error("Instructor preview requires its provider");
  }
  return context;
}
