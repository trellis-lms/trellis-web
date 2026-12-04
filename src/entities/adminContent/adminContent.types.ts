import type { Capability, Outcome, Persona, ScopeId } from "@/entities/identityAdmin/identityAdmin.types";
import type {
  CONTENT_ACTIONS,
  CONTENT_ERRORS,
  DATASET_LICENSES,
  QUESTION_FLAGS,
  QUESTION_STATES,
  RIGHTS_STATES,
  DATASET_VISIBILITY,
} from "./adminContent.constants";
export type ContentAction = (typeof CONTENT_ACTIONS)[keyof typeof CONTENT_ACTIONS];
export type ContentError = (typeof CONTENT_ERRORS)[keyof typeof CONTENT_ERRORS];
export type DatasetLicense = (typeof DATASET_LICENSES)[keyof typeof DATASET_LICENSES];
export type QuestionState = (typeof QUESTION_STATES)[keyof typeof QUESTION_STATES];
export type QuestionFlag = (typeof QUESTION_FLAGS)[keyof typeof QUESTION_FLAGS];
export type Dataset = {
  id: string;
  title: string;
  owner: string;
  source: string;
  scope: ScopeId;
  license: DatasetLicense;
  rights: (typeof RIGHTS_STATES)[keyof typeof RIGHTS_STATES];
  evidence: string;
  visibility: typeof DATASET_VISIBILITY;
  language: string;
  objective: string;
  revision: number;
  rightsHistory: {
    revision: number;
    rights: Dataset["rights"];
    license: DatasetLicense;
    evidence: string;
    reason: string;
    at: string;
  }[];
  currentVersion: number;
  versions: { version: number; hash: string; at: string; document: string }[];
  projectionId: string | null;
  ingestionRun: string;
  chunks: { id: string; label: string; excerpt: string }[];
  artifacts: { id: string; title: string; version: number }[];
  quality: { checked: number; accepted: number };
};
export type ContentQuestion = {
  id: string;
  familyId: string;
  title: string;
  stem: string;
  scope: ScopeId;
  state: QuestionState;
  revision: number;
  options: { id: string; text: string }[];
  answerId: string;
  rationale: string;
  objective: string;
  estimatedDifficulty: number;
  qualityEstimate: number;
  flags: QuestionFlag[];
  datasetId: string;
  datasetVersion: number;
  chunkId: string;
  generationRunId: string | null;
  usageReferences: string[];
  parentId: string | null;
};
export type QuestionFamily = { id: string; title: string; scope: ScopeId; masterId: string };
export type ContentAudit = {
  id: string;
  action: ContentAction;
  target: string;
  scope: ScopeId;
  reason: string;
  at: string;
  correlationId: string;
};
export type ContentModel = {
  datasets: Dataset[];
  questions: ContentQuestion[];
  families: QuestionFamily[];
  audit: ContentAudit[];
  sequence: number;
};
type ConfirmedContentCommand = { reason: string; confirmed: boolean };
export type ContentCommand = ConfirmedContentCommand &
  (
    | {
        kind: typeof CONTENT_ACTIONS.APPROVE | typeof CONTENT_ACTIONS.REJECT;
        questionIds: string[];
        expectedRevisions: Record<string, number>;
        verifiedIds: string[];
      }
    | {
        kind: typeof CONTENT_ACTIONS.RIGHTS;
        datasetId: string;
        expectedRevision: number;
        license: DatasetLicense;
        evidence: string;
      }
    | { kind: typeof CONTENT_ACTIONS.REVOKE; datasetId: string; expectedRevision: number }
  );
export type ContentActor = { persona: Persona; can: (capability: Capability) => boolean; outcome: Outcome };
export type ContentResult = { ok: true; model: ContentModel } | { ok: false; error: ContentError };
