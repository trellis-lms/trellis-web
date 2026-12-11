import type {
  InstructorModel,
  InstructorPersona,
  InstructorOutcome,
  InstructorScope,
} from "@/entities/instructor/model/instructor.types";
import type { RuntimeActor } from "../assessment/assessmentRuntime.types";
import type {
  CLASSROOM_ACTIONS as A,
  CLASSROOM_ERRORS,
  CLASSROOM_ROUND_KINDS,
  CLASSROOM_ROUND_STATES,
  CLASSROOM_JOIN_MODES,
  CLASSROOM_UNDERSTANDING,
  CLASSROOM_QUESTION_STATES,
  CLASSROOM_EXIT_POLICIES,
} from "./classroom.constants";
export type ClassroomActor = RuntimeActor & { persona: InstructorPersona; outcome: InstructorOutcome };
export type ClassroomError = (typeof CLASSROOM_ERRORS)[keyof typeof CLASSROOM_ERRORS];
export type Understanding = (typeof CLASSROOM_UNDERSTANDING)[keyof typeof CLASSROOM_UNDERSTANDING];
export type ClassroomSource = {
  kind: "classroom";
  assessmentId: string;
  ownerId: string;
  scope: InstructorScope;
  parentSessionId?: string;
  roundId?: string;
  questionRevisionId?: string;
};
export type ClassroomRound = {
  id: string;
  number: number;
  prompt: string;
  kind: (typeof CLASSROOM_ROUND_KINDS)[keyof typeof CLASSROOM_ROUND_KINDS];
  state: (typeof CLASSROOM_ROUND_STATES)[keyof typeof CLASSROOM_ROUND_STATES];
  at: string;
  closesAt: string;
  sessionId?: string;
  reports: { userId: string; value: Understanding; at: string }[];
};
export type ClassroomQuestion = {
  id: string;
  senderId: string;
  text: string;
  anonymous: boolean;
  at: string;
  voters: string[];
  state: (typeof CLASSROOM_QUESTION_STATES)[keyof typeof CLASSROOM_QUESTION_STATES];
};
export type ExitEdition = {
  id: string;
  prompts: string[];
  dueAt: string;
  policy: (typeof CLASSROOM_EXIT_POLICIES)[keyof typeof CLASSROOM_EXIT_POLICIES];
  at: string;
};
export type ClassroomData = {
  createdAt: string;
  joinCode: string;
  joinMode: (typeof CLASSROOM_JOIN_MODES)[keyof typeof CLASSROOM_JOIN_MODES];
  joinedIds: string[];
  rounds: ClassroomRound[];
  activeRoundId: string | null;
  questions: ClassroomQuestion[];
  exits: ExitEdition[];
  tickets: { userId: string; editionId: string; answers: string[]; at: string; late: boolean }[];
  rates: Record<string, { since: string; count: number }>;
};
export type ClassroomCommand =
  | {
      kind: typeof A.CREATE;
      classId: string;
      title: string;
      minutes: number;
      joinMode: ClassroomData["joinMode"];
    }
  | { kind: typeof A.JOIN; sessionId: string; code?: string }
  | ({ sessionId: string; expectedRevision: number } & (
      | {
          kind: typeof A.ROUND;
          roundKind: ClassroomRound["kind"];
          prompt: string;
          questionRevisionId?: string;
          minutes: number;
        }
      | { kind: typeof A.END_ROUND | typeof A.CLOSE }
      | { kind: typeof A.REOPEN; minutes: number }
      | { kind: typeof A.UNDERSTANDING; roundId: string; value: Understanding }
      | { kind: typeof A.QUESTION; text: string; anonymous: boolean }
      | { kind: typeof A.VOTE; questionId: string }
      | { kind: typeof A.MODERATE; questionId: string; state: ClassroomQuestion["state"] }
      | { kind: typeof A.EXIT_CONFIG; prompts: string[]; dueAt: string; policy: ExitEdition["policy"] }
      | { kind: typeof A.EXIT; editionId: string; answers: string[] }
    ));
export type ClassroomOutcome = { ok: true; sessionId?: string } | { ok: false; error: ClassroomError };
export type ClassroomResult = { model: InstructorModel; outcome: ClassroomOutcome };
