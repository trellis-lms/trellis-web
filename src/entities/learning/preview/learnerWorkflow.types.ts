import type { PlanCommand } from "../personalization/personalization.types";
import type { TutorCommand } from "../tutor/tutor.types";
import type { PronunciationCommand } from "../pronunciation/pronunciation.types";
import type { PrivacyCommand } from "../privacy/privacy.types";
import type {
  LearnerAccess,
  LearnerError,
  LearnerOutcome,
  LearnerPersona,
  LearnerPreviewModel,
} from "./learnerPreview.types";
export type LearnerWorkflowCommand = PlanCommand | TutorCommand | PronunciationCommand | PrivacyCommand;
export type LearnerWorkflowResult =
  { ok: true; id?: string; duplicate?: boolean } | { ok: false; error: LearnerError };
export type LearnerWorkflowActor = {
  now?: string;
  persona: LearnerPersona;
  access: LearnerAccess;
  outcome: LearnerOutcome;
};
export type LearnerWorkflowTransition = { model: LearnerPreviewModel; result: LearnerWorkflowResult };
