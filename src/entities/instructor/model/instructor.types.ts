import type { ClassPostError } from "../classPosts/classPosts.constants";
import type { SampleClassPost } from "../classPosts/classPosts.preview";
import type { VideoLessonError } from "../videoLessons/videoLessons.constants";
import type { MistakeRetry } from "@/entities/learning/mistakes/mistakes.types";
import type { SelfStudyRun, SelfStudySet } from "@/entities/learning/selfStudy/selfStudy.types";
import type { InboxRead } from "../inbox/inbox.types";
import type { MessagingState } from "@/entities/messaging/messaging.types";
import type { ExerciseAttempt } from "@/entities/learning/videoPractice/videoPractice.types";
import type { ReviewCard, ReviewLog, SentenceCardSettings } from "@/entities/learning/review/review.types";
import type { ReviewGameRun } from "@/entities/learning/assessment/reviewGames.types";
import type { ImportReceipt } from "@/entities/learning/contentImport/contentImport.types";
import type { StandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { AssessmentSession, SessionError } from "../sessions/assessmentSession.types";
import type { ReviewAttempt } from "../assessmentReview/assessmentReview.types";
import type { InstructorActivity } from "../learners/learnerManagement.types";
import type { GradingSubmission, GradingRubric, GradingError } from "../grading/grading.types";
import type { TeachingCohort } from "../groups/teachingGroups.types";
import type { AuthoredQuestion, QuestionAuthoringError } from "../questions/questionAuthoring.types";
import type { OwnedQuestionBank } from "../questions/questionBank.types";
import type { VideoAssignment, VideoLesson, VideoProgress } from "../videoLessons/videoLessons.types";
import type {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
  INSTRUCTOR_SCOPES,
} from "./instructor.constants";
export type InstructorPersona = (typeof INSTRUCTOR_PERSONAS)[keyof typeof INSTRUCTOR_PERSONAS];
export type InstructorCapability = (typeof INSTRUCTOR_CAPABILITIES)[keyof typeof INSTRUCTOR_CAPABILITIES];
export type InstructorError =
  | (typeof INSTRUCTOR_ERRORS)[keyof typeof INSTRUCTOR_ERRORS]
  | QuestionAuthoringError
  | GradingError
  | SessionError
  | VideoLessonError
  | ClassPostError;
export type InstructorOutcome = (typeof INSTRUCTOR_OUTCOMES)[keyof typeof INSTRUCTOR_OUTCOMES];
export type InstructorScope = (typeof INSTRUCTOR_SCOPES)[keyof typeof INSTRUCTOR_SCOPES];
import type { QuestionFamily } from "../questions/questionFamily.types";
export type InstructorModel = {
  questionFamilies: QuestionFamily[];
  contentNamespace: string;
  contentImports: ImportReceipt[];
  standaloneAssessments: StandaloneAssessment[];
  standaloneSequence: number;
  questionBanks: OwnedQuestionBank[];
  groupSequence: number;
  assessmentSessions: AssessmentSession[];
  sessionSequence: number;
  assessmentAttempts: ReviewAttempt[];
  activity: InstructorActivity[];
  activitySequence: number;
  questionBank: AuthoredQuestion[];
  questionSequence: number;
  teachingCohorts: TeachingCohort[];
  gradingSubmissions: GradingSubmission[];
  gradingRubrics: GradingRubric[];
  gradeSequence: number;
  videoLessons: VideoLesson[];
  videoAssignments: VideoAssignment[];
  videoProgress: VideoProgress[];
  reviewCards: ReviewCard[];
  reviewLogs: ReviewLog[];
  /** Every sentence exercise a learner answered, on a video page or in review. */
  exerciseAttempts: ExerciseAttempt[];
  sentenceCardSettings: SentenceCardSettings[];
  /** Learners who have seen the first-visit guide of Review (a backend setting later). */
  reviewGuideSeen: string[];
  /** Start-guide keys (`<role>:<id>`) whose owner hid the home's getting-started card. */
  startGuideHidden: string[];
  reviewGameRuns: ReviewGameRun[];
  /** Sets students wrote to practise alone; private to their author, never in a gradebook. */
  selfStudySets: SelfStudySet[];
  selfStudyRuns: SelfStudyRun[];
  /** Answers given again from the mistakes notebook, oldest first. */
  mistakeRetries: MistakeRetry[];
  inboxReads: InboxRead[];
  messaging: MessagingState;
  videoSequence: number;
  classPosts: SampleClassPost[];
  classPostSequence: number;
};
export type InstructorActor = {
  persona: InstructorPersona;
  outcome: InstructorOutcome;
  userId?: string;
  displayName?: string;
  now?: string;
};
/** Who the sample data belongs to: the signed-in account, so every owner-only rule passes. */
export type SampleOwner = { id: string; name: string };
export type InstructorResult = { ok: true; model: InstructorModel } | { ok: false; error: InstructorError };
