/** In-memory learner samples for the review screen; the review contract replaces them. No answer keys. */
import { createPracticeLibrary } from "../library/practiceLibrary.fixtures";
import type { LearnerPreviewModel } from "./learnerPreview.types";
export function createLearnerPreviewModel(): LearnerPreviewModel {
  return { revision: 1, library: createPracticeLibrary(), recallLog: [] };
}
