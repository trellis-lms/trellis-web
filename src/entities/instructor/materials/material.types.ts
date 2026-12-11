import type { PersonalResourceContext } from "@/entities/learning/studyPacks/studyPack.types";
import type {
  MATERIAL_STATES,
  MATERIAL_SCANS,
  MATERIAL_ACTIONS,
  MATERIAL_ERRORS,
  MATERIAL_LICENSES,
} from "./material.constants";
export type MaterialError = (typeof MATERIAL_ERRORS)[keyof typeof MATERIAL_ERRORS];
export type LearningDocument = {
  context?: PersonalResourceContext;
  id: string;
  courseSlug?: string;
  lessonId?: string;
  sourceId: string;
  version: number;
  fileName: string;
  mime: string;
  sizeBytes: number;
  checksum: string;
  provenance: string;
  license: (typeof MATERIAL_LICENSES)[keyof typeof MATERIAL_LICENSES];
  scan: (typeof MATERIAL_SCANS)[keyof typeof MATERIAL_SCANS];
  state: (typeof MATERIAL_STATES)[keyof typeof MATERIAL_STATES];
  revision: number;
  uploadedBy: string;
  published: boolean;
  history: { actor: string; at: string; action: string; reason: string }[];
};
export type LessonWithdrawal = {
  id: string;
  courseSlug: string;
  versionId: string;
  lessonId: string;
  at: string;
  actor: string;
  reason: string;
};
export type MaterialCommand = {
  kind: (typeof MATERIAL_ACTIONS)[keyof typeof MATERIAL_ACTIONS];
  target: string;
  courseSlug: string;
  lessonId: string;
  versionId: string;
  sampleId: string;
  expectedRevision: number;
  reason: string;
  confirmed: boolean;
};
