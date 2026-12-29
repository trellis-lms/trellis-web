import {
  EMPTY_MAIL_DRAFT,
  MAIL_PRESET_VALUES,
  MAIL_PRESETS,
  type MailPreset,
} from "./mailSettings.constants";
import type { MailSettings, MailSettingsDraft, MailSettingsRequest } from "./mailSettings.types";

export function toMailDraft(stored: MailSettings): MailSettingsDraft {
  return {
    host: stored.host ?? EMPTY_MAIL_DRAFT.host,
    port: stored.port ?? EMPTY_MAIL_DRAFT.port,
    security: stored.security ?? EMPTY_MAIL_DRAFT.security,
    username: stored.username ?? EMPTY_MAIL_DRAFT.username,
    password: EMPTY_MAIL_DRAFT.password,
    fromName: stored.fromName ?? EMPTY_MAIL_DRAFT.fromName,
    fromAddress: stored.fromAddress ?? EMPTY_MAIL_DRAFT.fromAddress,
  };
}

export function toMailRequest(draft: MailSettingsDraft): MailSettingsRequest {
  return {
    host: draft.host.trim(),
    port: draft.port,
    security: draft.security,
    username: draft.username.trim() || undefined,
    password: draft.password || undefined,
    fromName: draft.fromName.trim(),
    fromAddress: draft.fromAddress.trim(),
  };
}

export function presetOf(draft: MailSettingsDraft): MailPreset {
  const match = Object.values(MAIL_PRESETS).find(
    (preset) => preset !== MAIL_PRESETS.OTHER && MAIL_PRESET_VALUES[preset].host === draft.host.trim(),
  );
  return match ?? MAIL_PRESETS.OTHER;
}

export function isSameMailDraft(first: MailSettingsDraft, second: MailSettingsDraft) {
  return (Object.keys(first) as (keyof MailSettingsDraft)[]).every((key) => first[key] === second[key]);
}

/** A stored password is only good for the server and account it was typed for. */
export function needsMailPassword(stored: MailSettings, draft: MailSettingsDraft) {
  if (!draft.username.trim()) return false;
  const saved = toMailDraft(stored);
  return (
    !stored.passwordSet ||
    saved.host !== draft.host.trim() ||
    saved.port !== draft.port ||
    saved.security !== draft.security ||
    saved.username !== draft.username.trim()
  );
}
