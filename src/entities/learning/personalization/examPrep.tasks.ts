import type { LearnerPreviewModel } from "../preview/learnerPreview.types";
import type { StudySession } from "./personalization.types";
import type { PrepTask } from "./examPrep.types";
export function isPrepTask(value: StudySession | PrepTask): value is PrepTask {
  return "goalId" in value;
}
export function prepTasks(model: LearnerPreviewModel) {
  return model.studySessions.filter(isPrepTask);
}
export function courseStudySessions(model: LearnerPreviewModel) {
  return model.studySessions.filter((s): s is StudySession => !isPrepTask(s));
}
