import type { InstructorPersona, InstructorOutcome } from "@/entities/instructor/model/instructor.types";
import type { RichDocument, RichAsset } from "@/ui/editor/richText.types";
import type { PackActor, PackSources } from "../studyPacks/studyPack.types";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { GradingRubric } from "@/entities/instructor/grading/grading.types";
import type { SessionSettings } from "@/entities/instructor/sessions/assessmentSession.types";
import type {
  WORKBOOK_ACTIONS,
  WORKBOOK_ERRORS,
  WORKBOOK_BLOCKS,
  SELF_REVIEW_STATES,
} from "./workbook.constants";
export type WorkbookBlock = { id: string } & (
  | {
      kind:
        | typeof WORKBOOK_BLOCKS.TEXT
        | typeof WORKBOOK_BLOCKS.PASSAGE
        | typeof WORKBOOK_BLOCKS.TABLE
        | typeof WORKBOOK_BLOCKS.EXPLANATION;
      document: RichDocument;
    }
  | { kind: typeof WORKBOOK_BLOCKS.IMAGE; resourceId: string; version: number; alt: string }
  | { kind: typeof WORKBOOK_BLOCKS.RESOURCE; resourceId: string; version: number }
  | { kind: typeof WORKBOOK_BLOCKS.RECALL; itemId: string; revision: number; ownerId: string }
  | { kind: typeof WORKBOOK_BLOCKS.CHECKLIST; items: { id: string; label: string }[] }
  | { kind: typeof WORKBOOK_BLOCKS.QUESTION; revisionId: string; rubricId?: string }
  | { kind: typeof WORKBOOK_BLOCKS.OPEN; revisionId: string; rubricId?: string }
  | { kind: typeof WORKBOOK_BLOCKS.RUBRIC; rubricId: string }
);
export type WorkbookDraft = {
  title: string;
  subject: string;
  description: string;
  bankId: string;
  blocks: WorkbookBlock[];
};
export type WorkbookRevision = Readonly<WorkbookDraft & { id: string; number: number; at: string }>;
export type Workbook = {
  id: string;
  ownerId: string;
  revision: number;
  archived: boolean;
  draft: WorkbookDraft;
  versions: WorkbookRevision[];
};
export type SelfReview = {
  rubricId: string;
  criteria: {
    criterionId: string;
    state: (typeof SELF_REVIEW_STATES)[keyof typeof SELF_REVIEW_STATES];
    note: string;
  }[];
};
export type WorkbookProgress = { checks: string[]; selfReviews: SelfReview[] };
export type WorkbookAssessmentSource = {
  kind: "workbook";
  assessmentId: string;
  workbookId: string;
  revisionId: string;
  practiceOwnerId?: string;
  shareId?: string;
};
export type WorkbookActor = PackActor & {
  persona: InstructorPersona;
  outcome: InstructorOutcome;
};
export type WorkbookError = (typeof WORKBOOK_ERRORS)[keyof typeof WORKBOOK_ERRORS];
export type WorkbookOutcome =
  | { ok: true; workbookId?: string; sessionId?: string; rubricId?: string }
  | { ok: false; error: WorkbookError; blockId?: string };
export type WorkbookResult = { model: InstructorModel; outcome: WorkbookOutcome };
export type WorkbookInput = { actor: WorkbookActor; sources: PackSources };
export type WorkbookCommand =
  | {
      kind: typeof WORKBOOK_ACTIONS.SAVE;
      workbookId: string | null;
      expectedRevision: number;
      draft: WorkbookDraft;
    }
  | {
      kind: typeof WORKBOOK_ACTIONS.PUBLISH | typeof WORKBOOK_ACTIONS.ARCHIVE;
      workbookId: string;
      expectedRevision: number;
    }
  | { kind: typeof WORKBOOK_ACTIONS.RUBRIC; questionRevisionId: string; criteria: GradingRubric["criteria"] }
  | { kind: typeof WORKBOOK_ACTIONS.PRACTICE; workbookId: string; revisionId: string; token?: string }
  | {
      kind: typeof WORKBOOK_ACTIONS.ASSIGN;
      workbookId: string;
      revisionId: string;
      classId: string;
      settings: SessionSettings;
    };
export type WorkbookBlockView = {
  id: string;
  kind: WorkbookBlock["kind"];
  available: boolean;
  title?: string;
  document?: RichDocument;
  assets?: RichAsset[];
  body?: string;
  url?: string;
  alt?: string;
  revisionId?: string;
  items?: { id: string; label: string }[];
  rubric?: GradingRubric;
};
export type WorkbookView = {
  id: string;
  revisionId: string;
  title: string;
  subject: string;
  description: string;
  blocks: WorkbookBlockView[];
};
