import { OUTCOMES, PREVIEW_NOW } from "@/entities/identityAdmin/identityAdmin.constants";
import type { Outcome } from "@/entities/identityAdmin/identityAdmin.types";
import { CAPTION_ERRORS, MOVE_DIRECTIONS } from "./captionSources.constants";
import { CURRENT_ADMIN, SECOND_ADMIN } from "./captionSources.fixtures";
import { captionChanges, moveCaptionSource } from "./captionSources.selectors";
import type {
  CaptionPolicyResult,
  CaptionPolicySave,
  CaptionSourceSetting,
  CaptionSourcesModel,
} from "./captionSources.types";

function commit(
  model: CaptionSourcesModel,
  settings: CaptionSourceSetting[],
  author: string,
): CaptionSourcesModel {
  const version = model.version + 1;
  const changes = captionChanges(model.settings, settings);
  return {
    ...model,
    version,
    settings,
    history: [{ version, at: PREVIEW_NOW, author, changes }, ...model.history],
  };
}

/** Saves the whole list at once, so a reorder is never half applied. */
export function saveCaptionPolicy(
  model: CaptionSourcesModel,
  command: CaptionPolicySave,
  context: { canWrite: boolean; outcome: Outcome },
): CaptionPolicyResult {
  if (!context.canWrite) return { ok: false, error: CAPTION_ERRORS.FORBIDDEN };
  if (context.outcome === OUTCOMES.ERROR) return { ok: false, error: CAPTION_ERRORS.FAILURE };
  if (context.outcome === OUTCOMES.CONFLICT) {
    const theirs = commit(model, moveCaptionSource(model.settings, 1, MOVE_DIRECTIONS.DOWN), SECOND_ADMIN);
    return { ok: false, error: CAPTION_ERRORS.CONFLICT, model: theirs };
  }
  if (command.expectedVersion !== model.version) return { ok: false, error: CAPTION_ERRORS.CONFLICT };
  return { ok: true, model: commit(model, command.settings, CURRENT_ADMIN) };
}
