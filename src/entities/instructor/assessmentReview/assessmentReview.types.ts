import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { ClientLabel } from "@/shared/lib/clientLabel";
import type {
  AttemptState,
  IntegrityEvent,
  NetworkRecord,
  SubmitKind,
} from "@/entities/learning/assessment/assessmentRuntime.types";
import type { MatchingPair } from "@/entities/learning/assessment/question.interactions";
export type ReviewAttempt = {
  id: string;
  source?: AssessmentSource;
  sessionId?: string;
  actorId?: string;
  revision?: number;
  state?: AttemptState;
  startedAt?: string;
  expiresAt?: string | null;
  receipt?: { id: string; signature: string };
  /** What the teacher is shown about how the paper was taken (P6.1); older papers have none of it. */
  submitKind?: SubmitKind;
  clientStart?: ClientLabel;
  clientEnd?: ClientLabel;
  networkStart?: NetworkRecord;
  networkEnd?: NetworkRecord;
  integrityEvents?: IntegrityEvent[];
  /**
   * The order this student saw, chosen once at start (see `chooseAttemptOrder`). `null` or absent
   * means the paper's own order. Answers are stored by id, so grading never depends on it.
   */
  questionOrder?: string[] | null;
  optionOrder?: Record<string, string[]> | null;
  cohortId: string;
  learnerUserId: string;
  learnerName: string;
  assessmentId: string;
  submittedAt: string | null;
  answers: {
    pairs?: MatchingPair[];
    orderedIds?: string[];
    revisionId: string;
    selectedOptionIds: string[];
    text: string;
    points: number | null;
    manualSubmissionId: string | null;
  }[];
};
