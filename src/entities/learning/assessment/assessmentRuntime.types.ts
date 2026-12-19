import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { ATTEMPT_STATES, RUNTIME_ACTIONS, RUNTIME_ERRORS } from "./assessmentRuntime.constants";
export type AttemptState = (typeof ATTEMPT_STATES)[keyof typeof ATTEMPT_STATES];
import type { PracticeConfidence } from "../personalization/examPrep.types";
export type RuntimeActor = {
  personalization?: boolean;
  userId: string;
  name: string;
  now: string;
  available: boolean;
  institutionalLearnerId?: string;
  /** The class-member id of the signed-in student, when it differs from `userId` (see `LEARNER_MEMBER_IDS`). */
  memberId?: string;
};
import type { StructuredResponse } from "./question.interactions";
import type { WorkbookProgress } from "../workbooks/workbook.types";
export type RuntimeResponse = StructuredResponse & {
  confidence?: PracticeConfidence;
  revisionId: string;
  selectedOptionIds: string[];
  text: string;
};
export type RuntimeCommand = { sessionId: string } & (
  | { kind: typeof RUNTIME_ACTIONS.START; expectedSessionRevision: number }
  | {
      kind: typeof RUNTIME_ACTIONS.RESUME | typeof RUNTIME_ACTIONS.EXPIRE;
      attemptId: string;
      expectedRevision: number;
    }
  | {
      kind: typeof RUNTIME_ACTIONS.SAVE | typeof RUNTIME_ACTIONS.SUBMIT;
      attemptId: string;
      expectedRevision: number;
      responses: RuntimeResponse[];
      workbook?: WorkbookProgress;
    }
);
export type RuntimeResult =
  | { ok: true; model: InstructorModel; attemptId: string; receipt?: string }
  | { ok: false; error: (typeof RUNTIME_ERRORS)[keyof typeof RUNTIME_ERRORS] };

export type RuntimeError = (typeof RUNTIME_ERRORS)[keyof typeof RUNTIME_ERRORS];
export type RuntimeOutcome =
  { ok: true; attemptId: string; receipt?: string } | { ok: false; error: RuntimeError };
