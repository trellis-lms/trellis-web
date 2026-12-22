import { OUTCOMES, PREVIEW_NOW } from "@/entities/identityAdmin/identityAdmin.constants";
import type { Outcome } from "@/entities/identityAdmin/identityAdmin.types";
import {
  CAPTION_ERRORS,
  CAPTION_KEY_CHANGE_KINDS,
  CAPTION_KEY_ERRORS,
  CAPTION_KEY_MAX_LENGTH,
  CAPTION_KEY_MIN_LENGTH,
  CAPTION_KEY_VISIBLE_CHARS,
  MOVE_DIRECTIONS,
} from "./captionSources.constants";
import { CURRENT_ADMIN, SECOND_ADMIN } from "./captionSources.fixtures";
import { captionChanges, moveCaptionSource } from "./captionSources.selectors";
import type {
  CaptionChange,
  CaptionKeyResult,
  CaptionKeySave,
  CaptionPolicyResult,
  CaptionPolicySave,
  CaptionSourceSetting,
  CaptionSourcesModel,
} from "./captionSources.types";

function withHistory(
  model: CaptionSourcesModel,
  author: string,
  changes: CaptionChange[],
): CaptionSourcesModel["history"] {
  return [{ id: `change-${model.history.length + 1}`, at: PREVIEW_NOW, author, changes }, ...model.history];
}

function commit(
  model: CaptionSourcesModel,
  settings: CaptionSourceSetting[],
  author: string,
): CaptionSourcesModel {
  const changes = captionChanges(model.settings, settings);
  return {
    ...model,
    version: model.version + 1,
    settings,
    history: withHistory(model, author, changes),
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

function isKeyShaped(key: string): boolean {
  return key.length >= CAPTION_KEY_MIN_LENGTH && key.length <= CAPTION_KEY_MAX_LENGTH && !/\s/.test(key);
}

/**
 * Saves or removes one provider's key, apart from the policy. Only the last characters are kept:
 * the typed key is dropped here, as the backend never sends one back.
 */
export function saveCaptionKey(
  model: CaptionSourcesModel,
  command: CaptionKeySave,
  context: { canWrite: boolean; outcome: Outcome },
): CaptionKeyResult {
  if (!context.canWrite) return { ok: false, error: CAPTION_KEY_ERRORS.FORBIDDEN };
  if (command.key !== null && !isKeyShaped(command.key))
    return { ok: false, error: CAPTION_KEY_ERRORS.INVALID };
  if (context.outcome === OUTCOMES.ERROR) return { ok: false, error: CAPTION_KEY_ERRORS.FAILURE };
  const { provider, key } = command;
  const saved =
    key === null
      ? null
      : { lastFour: key.slice(-CAPTION_KEY_VISIBLE_CHARS), by: CURRENT_ADMIN, at: PREVIEW_NOW };
  const kind = saved ? CAPTION_KEY_CHANGE_KINDS.KEY_SAVED : CAPTION_KEY_CHANGE_KINDS.KEY_REMOVED;
  return {
    ok: true,
    model: {
      ...model,
      keys: model.keys.map((item) =>
        item.provider === provider ? { provider, saved, isRejected: false } : item,
      ),
      history: withHistory(model, CURRENT_ADMIN, [{ kind, provider }]),
    },
  };
}
