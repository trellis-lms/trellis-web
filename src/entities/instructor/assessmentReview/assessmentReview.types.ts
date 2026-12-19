import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { AttemptState } from "@/entities/learning/assessment/assessmentRuntime.types";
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
