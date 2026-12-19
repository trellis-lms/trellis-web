import type { PracticeModeRun } from "@/entities/learning/practiceModes/practiceMode.types";
import type { ClassroomData } from "@/entities/learning/classroom/classroom.types";
import type {
  SESSION_LATE_POLICIES,
  SESSION_ASSISTANCE,
} from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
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
} from "./assessmentSession.constants";
export type SessionState = (typeof SESSION_STATES)[keyof typeof SESSION_STATES];
export type SessionError = (typeof SESSION_ERRORS)[keyof typeof SESSION_ERRORS];
export type SessionAction = (typeof SESSION_ACTIONS)[keyof typeof SESSION_ACTIONS];
export type SessionChannel = (typeof SESSION_CHANNELS)[number];
export type SessionKeyboard = (typeof SESSION_KEYBOARDS)[keyof typeof SESSION_KEYBOARDS];
export type SessionIdentityField = (typeof SESSION_IDENTITY_FIELDS)[keyof typeof SESSION_IDENTITY_FIELDS];
/** How the paper is delivered and protected; the mock's proposal for the future exam contract. */
export type SessionDelivery = {
  computerLab: boolean;
  password: string;
  proctoring: (typeof SESSION_PROCTORING)[keyof typeof SESSION_PROCTORING];
  identityFields: SessionIdentityField[];
  appOnly: boolean;
  shuffleQuestions: boolean;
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
  timezone: string;
  durationMinutes: number | null;
  maxAttempts: number | null;
  audience: (typeof SESSION_AUDIENCES)[keyof typeof SESSION_AUDIENCES];
  audienceIds: string[];
  disclosure: Record<SessionChannel, (typeof SESSION_DISCLOSURES)[keyof typeof SESSION_DISCLOSURES]>;
  threshold: number;
  hideIncorrectAnswers: boolean;
  delivery: SessionDelivery;
};
export type SessionParticipant = {
  learnerId: string;
  userId?: string;
  name?: string;
  cohortId?: string;
  attemptIds?: string[];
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
  at: string;
};
export type SessionSourceRef =
  | { source: Extract<AssessmentSource, { kind: "course" }>; courseSlug: string; versionId: string }
  | { source: Exclude<AssessmentSource, { kind: "course" }>; courseSlug?: never; versionId?: never };
export type AssessmentSession = SessionSourceRef & {
  classroom?: ClassroomData;
  practiceGame?: PracticeModeRun;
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
  | { kind: typeof SESSION_ACTIONS.ALIAS; learnerId: string; alias: string }
);
export type SessionSection = "overview" | "settings" | "results" | "insights";
