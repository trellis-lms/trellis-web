import type { StatementScoring } from "@/entities/learning/assessment/scoring.constants";
import type {
  SESSION_LATE_POLICIES,
  SESSION_ASSISTANCE,
} from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { Reminder } from "../inbox/inbox.types";
import type { RichDocument } from "@/ui/editor/richText.types";
import type {
  SESSION_STATES,
  SESSION_MODES,
  SESSION_AUDIENCES,
  SESSION_DISCLOSURES,
  SESSION_CHANNELS,
  SESSION_ACTIONS,
  SESSION_ERRORS,
  SESSION_PROCTORING,
  SESSION_GROUP_ORDER,
  SESSION_KEYBOARDS,
  SESSION_IDENTITY_FIELDS,
  SESSION_PARTICIPANT_VIA,
} from "./assessmentSession.constants";
export type SessionState = (typeof SESSION_STATES)[keyof typeof SESSION_STATES];
export type SessionError = (typeof SESSION_ERRORS)[keyof typeof SESSION_ERRORS];
export type SessionAction = (typeof SESSION_ACTIONS)[keyof typeof SESSION_ACTIONS];
export type SessionChannel = (typeof SESSION_CHANNELS)[number];
export type SessionKeyboard = (typeof SESSION_KEYBOARDS)[keyof typeof SESSION_KEYBOARDS];
export type SessionIdentityField = (typeof SESSION_IDENTITY_FIELDS)[keyof typeof SESSION_IDENTITY_FIELDS];
/** How the paper is delivered and protected; the mock's proposal for the future exam contract. */
export type SessionParticipantVia = (typeof SESSION_PARTICIPANT_VIA)[keyof typeof SESSION_PARTICIPANT_VIA];
/** The public address of a round: `/t/<code>`. Turning it off or replacing the code stops the old one. */
export type SessionLink = { code: string; enabled: boolean };
export type SessionDelivery = {
  computerLab: boolean;
  password: string;
  proctoring: (typeof SESSION_PROCTORING)[keyof typeof SESSION_PROCTORING];
  identityFields: SessionIdentityField[];
  appOnly: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  groupOrder: (typeof SESSION_GROUP_ORDER)[keyof typeof SESSION_GROUP_ORDER];
  hideGroupTitles: boolean;
  restartNumbering: boolean;
  keyboards: SessionKeyboard[];
  hideAttemptCount: boolean;
};
export type SessionSettings = {
  name: string;
  mode: (typeof SESSION_MODES)[keyof typeof SESSION_MODES];
  purpose: string;
  instructions: RichDocument;
  notice: RichDocument;
  paperHeader: string;
  dueAt: string;
  lateSubmission: (typeof SESSION_LATE_POLICIES)[keyof typeof SESSION_LATE_POLICIES];
  assistance: (typeof SESSION_ASSISTANCE)[keyof typeof SESSION_ASSISTANCE];
  opensAt: string;
  closesAt: string;
  durationMinutes: number | null;
  maxAttempts: number | null;
  audience: (typeof SESSION_AUDIENCES)[keyof typeof SESSION_AUDIENCES];
  audienceIds: string[];
  disclosure: Record<SessionChannel, (typeof SESSION_DISCLOSURES)[keyof typeof SESSION_DISCLOSURES]>;
  threshold: number;
  hideIncorrectAnswers: boolean;
  /** Open the results the moment a fully marked paper is handed in. Absent on rounds stored before it was kept. */
  releaseAtHandIn?: boolean;
  /** How a true/false statement set is marked; absent means all or nothing. */
  statementScoring?: StatementScoring;
  /** The taker must stay in full screen; the exam page asks for it and shows a bar when it is off. */
  requireFullScreen: boolean;
  /** Hand the paper in when the taker has left this many times; `null` only records the leaves. */
  autoSubmitAfterLeaves: number | null;
  delivery: SessionDelivery;
};
export type SessionParticipant = {
  learnerId: string;
  userId?: string;
  name?: string;
  cohortId?: string;
  attemptIds?: string[];
  /** Set when the person came in through the round's link and is not on the class roster. */
  via?: SessionParticipantVia;
  /** A guest's optional email, kept only so the teacher can send the result. */
  email?: string;
  restricted: boolean;
  invalidated: boolean;
  started: boolean;
  attemptId: string | null;
  alias: string;
  aliasHistory: { before: string; after: string; reason: string; at: string }[];
};
export type SessionRelease = {
  attemptId?: string;
  gradeRefs?: Record<string, { submissionId: string; gradeId: string }>;
  learnerId: string;
  signature: string;
  policyRevision: number;
  channels: Record<SessionChannel, boolean>;
  /** The answer-key rule in force at release; absent on releases stored before it was kept. */
  hideIncorrectAnswers?: boolean;
  at: string;
};
export type SessionSourceRef = { source: AssessmentSource };
export type AssessmentSession = SessionSourceRef & {
  classId?: string;
  publishedAt?: string;
  membershipRevision?: number;
  id: string;
  assessmentId: string;
  revision: number;
  policyRevision: number;
  state: SessionState;
  settings: SessionSettings;
  participants: SessionParticipant[];
  releases: SessionRelease[];
  /** Oldest first. */
  reminders?: Reminder[];
  link: SessionLink;
};
export type SessionCommand = {
  sessionId: string;
  expectedRevision: number;
  reason: string;
  confirmed: boolean;
} & (
  | {
      kind: typeof SESSION_ACTIONS.CREATE;
      source: AssessmentSource;
      classId?: string;
      settings: SessionSettings;
      /** Assign: open the new round at once (or schedule it when `opensAt` is still ahead). */
      open?: boolean;
    }
  | { kind: typeof SESSION_ACTIONS.SAVE; settings: SessionSettings }
  | {
      kind:
        | typeof SESSION_ACTIONS.SCHEDULE
        | typeof SESSION_ACTIONS.OPEN
        | typeof SESSION_ACTIONS.CLOSE
        | typeof SESSION_ACTIONS.CANCEL
        | typeof SESSION_ACTIONS.ARCHIVE;
    }
  | {
      kind:
        typeof SESSION_ACTIONS.RESTRICT | typeof SESSION_ACTIONS.RESTORE | typeof SESSION_ACTIONS.INVALIDATE;
      learnerIds: string[];
    }
  | { kind: typeof SESSION_ACTIONS.RELEASE; learnerIds: string[]; signatures: Record<string, string> }
  | { kind: typeof SESSION_ACTIONS.REMIND; studentIds: string[]; text: string }
  | { kind: typeof SESSION_ACTIONS.ALIAS; learnerId: string; alias: string }
  | {
      kind:
        | typeof SESSION_ACTIONS.LINK_ON
        | typeof SESSION_ACTIONS.LINK_OFF
        | typeof SESSION_ACTIONS.LINK_REPLACE;
    }
);
export type SessionSection = "overview" | "settings" | "results" | "insights";
