import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { ClientLabel } from "@/shared/lib/clientLabel";
import type {
  ATTEMPT_STATES,
  INTEGRITY_KINDS,
  RUNTIME_ACTIONS,
  RUNTIME_ERRORS,
  SUBMIT_KINDS,
} from "./assessmentRuntime.constants";
export type AttemptState = (typeof ATTEMPT_STATES)[keyof typeof ATTEMPT_STATES];
export type RuntimeActor = {
  userId: string;
  name: string;
  now: string;
  available: boolean;
  institutionalLearnerId?: string;
  /** The class-member id of the signed-in student, when it differs from `userId` (see `LEARNER_MEMBER_IDS`). */
  memberId?: string;
  /** The browser and device of the request. The real backend reads it from the request headers. */
  client?: ClientLabel;
};
export type SubmitKind = (typeof SUBMIT_KINDS)[keyof typeof SUBMIT_KINDS];
export type IntegrityKind = (typeof INTEGRITY_KINDS)[keyof typeof INTEGRITY_KINDS];
/** One leave: from the first signal to the return, in UTC instants. `id` is the client's idempotency key. */
export type IntegrityEvent = {
  id: string;
  kind: IntegrityKind;
  leftAt: string;
  returnedAt: string;
  secondsAway: number;
};
export type NetworkRecord = { ipMasked: string; ipChanged: boolean };
import type { StructuredResponse } from "./question.interactions";
export type RuntimeResponse = StructuredResponse & {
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
      /** Only read for a hand-in; absent means the student handed in. */
      submitKind?: SubmitKind;
    }
  | { kind: typeof RUNTIME_ACTIONS.RECORD_LEAVE; attemptId: string; event: IntegrityEvent }
);
export type RuntimeResult =
  | { ok: true; model: InstructorModel; attemptId: string; receipt?: string }
  | { ok: false; error: (typeof RUNTIME_ERRORS)[keyof typeof RUNTIME_ERRORS] };

export type RuntimeError = (typeof RUNTIME_ERRORS)[keyof typeof RUNTIME_ERRORS];
export type RuntimeOutcome =
  { ok: true; attemptId: string; receipt?: string } | { ok: false; error: RuntimeError };
