import type { AssessmentSettings } from "../assessmentReview/assessmentReview.types";
import type { CourseLanguage } from "@/entities/learning/learning.constants";
import type { StudioCourse, StudioLessonDraft } from "@/entities/learning/studio/studio.types";
import type { InstructorCourse } from "../model/instructor.types";
import type {
  COURSE_VERSION_STATES,
  OUTCOME_FRAMEWORKS,
  PREFLIGHT_CHECKS,
  PREREQUISITE_KINDS,
  VERSION_ACTIONS,
  VERSION_ERRORS,
  VERSION_REFERENCE_KINDS,
} from "./courseVersion.constants";
export type VersionError = (typeof VERSION_ERRORS)[keyof typeof VERSION_ERRORS];
export type VersionState = (typeof COURSE_VERSION_STATES)[keyof typeof COURSE_VERSION_STATES];
export type OutcomeFramework = (typeof OUTCOME_FRAMEWORKS)[keyof typeof OUTCOME_FRAMEWORKS];
export type OutcomeDefinition = {
  id: string;
  language: CourseLanguage;
  framework: OutcomeFramework;
  taxonomyVersion: string;
  active: boolean;
  level: string;
  label: string;
};
export type Prerequisite = {
  targetId: string;
  kind: (typeof PREREQUISITE_KINDS)[keyof typeof PREREQUISITE_KINDS];
  score: string;
};
export type LessonRules = { prerequisites: Prerequisite[]; outcomeIds: string[] };
export type VersionContent = {
  course: StudioCourse;
  lessons: StudioLessonDraft[];
  rules: Record<string, LessonRules>;
  sourceReference: InstructorCourse["sourceReference"];
  assessments: {
    id: string;
    title: string;
    lessonId: string;
    questionRevisionIds: string[];
    rubricIds?: Readonly<Record<string, string>>;
    ready: boolean;
    settings?: AssessmentSettings;
  }[];
};
export type CourseVersion = Readonly<{
  id: string;
  number: number;
  state: VersionState;
  author: string;
  at: string;
  summary: string;
  content: VersionContent;
}>;
export type CourseDraftVersion = { id: string; number: number; baseVersionId: string; summary: string };
export type CourseVersioning = {
  draft: CourseDraftVersion | null;
  history: CourseVersion[];
  rules: Record<string, LessonRules>;
  assessments: VersionContent["assessments"];
  references: {
    id: string;
    label: string;
    kind: (typeof VERSION_REFERENCE_KINDS)[keyof typeof VERSION_REFERENCE_KINDS];
    versionId: string;
  }[];
};
export type VersionCommand = { courseSlug: string; expectedRevision: number } & (
  | { kind: typeof VERSION_ACTIONS.RULES; draftId: string; lessonId: string; rules: LessonRules }
  | { kind: typeof VERSION_ACTIONS.CREATE; sourceVersionId: string; summary: string; confirmed: boolean }
  | { kind: typeof VERSION_ACTIONS.PUBLISH; draftId: string; confirmed: boolean; hasUnsaved: boolean }
);
export type PreflightCheck = {
  id: (typeof PREFLIGHT_CHECKS)[keyof typeof PREFLIGHT_CHECKS];
  passed: boolean;
};
