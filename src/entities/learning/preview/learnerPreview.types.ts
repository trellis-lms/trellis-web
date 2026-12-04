import type { RecallLog } from "../library/flashcard.types";
import type { PracticeEntry } from "../library/practiceLibrary.types";
import type { CourseArt, CourseLanguage } from "../learning.constants";
import type {
  LEARNER_PERSONAS,
  LEARNER_ACCESS,
  LEARNER_OUTCOMES,
  LEARNER_ERRORS,
  LEARNER_SOURCE_STATES,
} from "./learnerPreview.constants";
export type LearnerPersona = (typeof LEARNER_PERSONAS)[keyof typeof LEARNER_PERSONAS];
export type LearnerAccess = (typeof LEARNER_ACCESS)[keyof typeof LEARNER_ACCESS];
export type LearnerOutcome = (typeof LEARNER_OUTCOMES)[keyof typeof LEARNER_OUTCOMES];
export type LearnerError = (typeof LEARNER_ERRORS)[keyof typeof LEARNER_ERRORS];
export type LearnerLesson = {
  id: string;
  title: string;
  minutes: number;
  paragraphs: string[];
  sourceIds: string[];
  published: boolean;
  completed: boolean;
  prerequisiteId: string | null;
};
export type LearnerCourse = {
  slug: string;
  title: string;
  language: CourseLanguage;
  art: CourseArt;
  learnerId: string;
  enrollmentId: string;
  version: string;
  active: boolean;
  published: boolean;
  progress: number;
  currentLessonId: string;
  lessons: LearnerLesson[];
};
export type LearnerSource = {
  id: string;
  courseSlug: string;
  lessonId: string;
  version: string;
  title: string;
  paragraph: string;
  state: (typeof LEARNER_SOURCE_STATES)[keyof typeof LEARNER_SOURCE_STATES];
};
export type LearnerPreferences = {
  personalization: boolean;
  voice: boolean;
  tutorHistory: boolean;
  dailyMinutes: number;
};
export type LearnerPreviewModel = {
  library: PracticeEntry[];
  recallLog: RecallLog[];
  courses: LearnerCourse[];
  sources: LearnerSource[];
  preferences: Record<string, LearnerPreferences>;
  officialResults: { learnerId: string; courseSlug: string; title: string; score: number; max: number }[];
  revision: number;
};
