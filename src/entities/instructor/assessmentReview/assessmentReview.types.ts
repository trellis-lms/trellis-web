import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { AttemptState } from "@/entities/learning/assessment/assessmentRuntime.types";
import type { RichDocument } from "@/ui/editor/richText.types";
import type { ASSESSMENT_FEEDBACK } from "./assessmentReview.constants";
export type AssessmentSettings = {
  instructions?: RichDocument;
  durationMinutes: number;
  maxAttempts: number;
  feedback: (typeof ASSESSMENT_FEEDBACK)[keyof typeof ASSESSMENT_FEEDBACK];
};
export type AssessmentSettingsCommand = {
  courseSlug: string;
  assessmentId: string | null;
  expectedRevision: number;
  title: string;
  lessonId: string;
  settings: AssessmentSettings;
  confirmed: boolean;
};
import type { PracticeConfidence } from "@/entities/learning/personalization/examPrep.types";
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
  courseSlug?: string;
  cohortId: string;
  versionId?: string;
  studentId: string;
  studentName: string;
  assessmentId: string;
  submittedAt: string | null;
  answers: {
    confidence?: PracticeConfidence;
    revisionId: string;
    selectedOptionIds: string[];
    text: string;
    points: number | null;
    manualSubmissionId: string | null;
  }[];
};
