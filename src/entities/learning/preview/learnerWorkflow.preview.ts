import type { LearnerPreviewModel } from "./learnerPreview.types";
import type {
  LearnerWorkflowActor,
  LearnerWorkflowCommand,
  LearnerWorkflowTransition,
} from "./learnerWorkflow.types";
import { PLAN_ACTIONS as P } from "../personalization/personalization.constants";
import { TUTOR_ACTIONS as T } from "../tutor/tutor.constants";
import { PRONUNCIATION_ACTIONS as V } from "../pronunciation/pronunciation.constants";
import { PRIVACY_ACTIONS as D } from "../privacy/privacy.constants";
import { applyPlanCommand } from "../personalization/personalization.preview";
import { applyTutorCommand } from "../tutor/tutor.preview";
import { applyPronunciationCommand } from "../pronunciation/pronunciation.preview";
import { applyPrivacyCommand } from "../privacy/privacy.preview";
export function applyLearnerWorkflow(
  model: LearnerPreviewModel,
  command: LearnerWorkflowCommand,
  actor: LearnerWorkflowActor,
): LearnerWorkflowTransition {
  switch (command.kind) {
    case P.PREFERENCES:
    case P.ADD:
    case P.REMOVE:
      return applyPlanCommand(model, command, actor);
    case T.ASK:
    case T.FEEDBACK:
    case T.REPORT:
    case T.CLEAR:
      return applyTutorCommand(model, command, actor);
    case V.SUBMIT:
    case V.REMOVE:
      return applyPronunciationCommand(model, command, actor);
    case D.REQUEST:
      return applyPrivacyCommand(model, command, actor);
  }
}
