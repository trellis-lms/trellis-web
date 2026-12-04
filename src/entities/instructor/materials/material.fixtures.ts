/** Metadata-only private document scenarios; replace with authorized upload/review contracts. */
import {
  MATERIAL_SAMPLE_IDS as I,
  MATERIAL_SCANS as S,
  MATERIAL_LICENSES as L,
  MATERIAL_STATES,
} from "./material.constants";
import { INSTRUCTOR_COURSE_IDS } from "../model/instructor.constants";
import type { LearningDocument } from "./material.types";
export const MATERIAL_SAMPLES = [
  {
    id: I.CLEAN,
    fileName: "daily-routine-guide.pdf",
    mime: "application/pdf",
    sizeBytes: 48212,
    checksum: "sample-sha256-clean",
    provenance: "Original teaching handout supplied by the sample contributor",
    scan: S.CLEAN,
    license: L.PERMITTED,
  },
  {
    id: I.SCAN,
    fileName: "workbook-awaiting-check.pdf",
    mime: "application/pdf",
    sizeBytes: 83412,
    checksum: "sample-sha256-pending",
    provenance: "Sample upload awaiting checks",
    scan: S.PENDING,
    license: L.PERMITTED,
  },
  {
    id: I.RIGHTS,
    fileName: "unverified-reading.pdf",
    mime: "application/pdf",
    sizeBytes: 52714,
    checksum: "sample-sha256-rights",
    provenance: "External sample with unconfirmed reuse permission",
    scan: S.CLEAN,
    license: L.UNKNOWN,
  },
  {
    id: I.BLOCKED,
    fileName: "unsupported-archive.zip",
    mime: "application/zip",
    sizeBytes: 92001,
    checksum: "sample-sha256-blocked",
    provenance: "Unsupported sample archive",
    scan: S.BLOCKED,
    license: L.UNKNOWN,
  },
];
export function createLearningDocuments(): LearningDocument[] {
  const sample = MATERIAL_SAMPLES[0];
  if (!sample) return [];
  return [
    {
      ...sample,
      id: "document-chinese-1",
      courseSlug: INSTRUCTOR_COURSE_IDS.CHINESE,
      lessonId: "practice-greetings",
      sourceId: "instructor-chinese-handout",
      version: 1,
      state: MATERIAL_STATES.PENDING,
      revision: 1,
      uploadedBy: "Content contributor",
      published: false,
      history: [],
    },
    {
      ...sample,
      id: "document-english-1",
      courseSlug: INSTRUCTOR_COURSE_IDS.ENGLISH,
      lessonId: "pinyin",
      sourceId: "dataset-language",
      version: 8,
      fileName: "everyday-communication.pdf",
      state: MATERIAL_STATES.APPROVED,
      revision: 1,
      uploadedBy: "Content contributor",
      published: true,
      history: [],
    },
  ];
}
