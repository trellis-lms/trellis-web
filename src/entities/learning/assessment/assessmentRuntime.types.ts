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
import type { QuestionKind } from "../studio/studio.constants";
/** One statement of a true/false group and the taker's call on it; a statement left out is unanswered. */
export type StatementAnswer = { statementId: string; value: boolean };
export type RuntimeResponse = StructuredResponse & {
  revisionId: string;
  selectedOptionIds: string[];
  text: string;
  /** Only for a true/false group, where "false" and "not answered" must differ. */
  statementAnswers?: StatementAnswer[];
};
type PaperEntry = { id: string; text: string };
/** One question as a taker sees it on the paper: no key, no explanation, choices in the attempt's order. */
export type PaperQuestion = {
  revisionId: string;
  kind: QuestionKind;
  prompt: string;
  passage?: string;
  /** The title of the section this question opens, when the paper has named sections. */
  sectionTitle?: string;
  matching?: { left: PaperEntry[]; right: PaperEntry[] };
  ordering?: { items: PaperEntry[] };
  options: PaperEntry[];
  /** A true/false group: each statement is answered true or false on its own. */
  statements?: PaperEntry[];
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
