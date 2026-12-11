import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { RuntimeActor, RuntimeResponse } from "../assessment/assessmentRuntime.types";
import type { PracticeEntry } from "../library/practiceLibrary.types";
import type {
  PACK_ACTIONS,
  PACK_RESOURCE_ACTIONS,
  PACK_ITEM_KINDS,
  PACK_RESOURCE_KINDS,
  PACK_LICENSES,
  PACK_ERRORS,
} from "./studyPack.constants";
export type PackError = (typeof PACK_ERRORS)[keyof typeof PACK_ERRORS];
export type PackActor = RuntimeActor & { guest: boolean; libraryOwnerId?: string };
export type PackSources = {
  library: readonly PracticeEntry[];
  sharedRecall?: readonly { id: string; revision: number; term: string; example: string }[];
};
export type PackItem =
  | { kind: typeof PACK_ITEM_KINDS.QUESTION; revisionId: string }
  | { kind: typeof PACK_ITEM_KINDS.RESOURCE; resourceId: string; version: number }
  | { kind: typeof PACK_ITEM_KINDS.RECALL; itemId: string; revision: number; ownerId: string }
  | { kind: typeof PACK_ITEM_KINDS.WORKBOOK; workbookId: string; revisionId: string };
export type PackDraft = {
  title: string;
  subject: string;
  topics: string[];
  description: string;
  publicAlias: string;
  items: PackItem[];
};
export type PackRevision = Readonly<PackDraft & { id: string; number: number; at: string }>;
export type StudyPack = {
  id: string;
  ownerId: string;
  revision: number;
  archived: boolean;
  draft: PackDraft;
  versions: PackRevision[];
  attribution?: { packId: string; revisionId: string; alias: string; license: PackLicense };
};
export type PackLicense = (typeof PACK_LICENSES)[keyof typeof PACK_LICENSES];
export type PackShare = {
  id: string;
  token: string;
  packId: string;
  revisionId: string;
  allowCopy: boolean;
  license: PackLicense;
  revoked: boolean;
  at: string;
};
export type SavedPack = {
  id: string;
  ownerId: string;
  packId: string;
  revisionId: string;
  shareId: string;
  title: string;
  at: string;
};
export type PackClaimReceipt = { claimId: string; ownerId: string; signature: string; attemptId: string };
export type PersonalResourceRevision = {
  name?: string;
  version: number;
  kind: (typeof PACK_RESOURCE_KINDS)[keyof typeof PACK_RESOURCE_KINDS];
  body: string;
  url: string;
  checksum: string;
  sizeBytes: number;
  license: PackLicense;
  allowCopy: boolean;
  at: string;
};
export type PersonalResourceContext = {
  kind: "personal";
  ownerId: string;
  versions: PersonalResourceRevision[];
  withdrawn: boolean;
};
export type PackResourceCommand = {
  kind: (typeof PACK_RESOURCE_ACTIONS)[keyof typeof PACK_RESOURCE_ACTIONS];
  resourceId: string | null;
  expectedRevision: number;
  name: string;
  resource: Omit<PersonalResourceRevision, "version" | "at">;
  rightsConfirmed: boolean;
};
export type GuestClaim = { claimId: string; token: string; revisionId: string; responses: RuntimeResponse[] };
export type PackCommand =
  | { kind: typeof PACK_ACTIONS.SAVE; packId: string | null; expectedRevision: number; draft: PackDraft }
  | { kind: typeof PACK_ACTIONS.PUBLISH; packId: string; expectedRevision: number; rightsConfirmed: boolean }
  | { kind: typeof PACK_ACTIONS.ARCHIVE; packId: string; expectedRevision: number; rightsConfirmed: boolean }
  | {
      kind: typeof PACK_ACTIONS.SHARE;
      packId: string;
      expectedRevision: number;
      revisionId: string;
      token: string;
      license: PackLicense;
      allowCopy: boolean;
      rightsConfirmed: boolean;
    }
  | { kind: typeof PACK_ACTIONS.REVOKE; shareId: string; expectedRevision: number }
  | { kind: typeof PACK_ACTIONS.SAVE_SHARED | typeof PACK_ACTIONS.COPY; token: string }
  | { kind: typeof PACK_ACTIONS.REMOVE_SAVED; savedId: string }
  | {
      kind: typeof PACK_ACTIONS.PRACTICE;
      packId: string;
      revisionId: string;
      token?: string;
      sample: boolean;
    }
  | { kind: typeof PACK_ACTIONS.CLAIM; claim: GuestClaim };
export type PackResult =
  | {
      ok: true;
      model: InstructorModel;
      packId?: string;
      shareId?: string;
      sessionId?: string;
      attemptId?: string;
    }
  | { ok: false; error: PackError };
export type StudyPackAssessmentSource = {
  kind: "studyPack";
  assessmentId: string;
  packId: string;
  revisionId: string;
  shareId?: string;
  sample: boolean;
};
