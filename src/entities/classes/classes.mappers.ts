import { CLASS_DESCRIPTION_MAX, CLASS_NAME_MAX } from "./classes.constants";
import type { ClassRequest } from "./classes.types";

/** The fields of the class form before they are sent. */
export type ClassDraft = { name: string; description: string };

export type ClassDraftErrors = { name?: "required" | "tooLong"; description?: "tooLong" };

/** Characters as the user sees them: an emoji counts once, like the backend's code points. */
const length = (value: string) => Array.from(value).length;

/** The same rules as the backend, so a field error shows before anything is sent. */
export function validateClassDraft(draft: ClassDraft): ClassDraftErrors {
  const name = draft.name.trim(),
    description = draft.description.trim();
  const errors: ClassDraftErrors = {};
  if (!name) errors.name = "required";
  else if (length(name) > CLASS_NAME_MAX) errors.name = "tooLong";
  if (length(description) > CLASS_DESCRIPTION_MAX) errors.description = "tooLong";
  return errors;
}

export function toClassRequest(draft: ClassDraft): ClassRequest {
  const description = draft.description.trim();
  return { name: draft.name.trim(), ...(description ? { description } : {}) };
}

/** Problem members listing what blocks an archive (`ClassroomErrors.BLOCKERS_PROPERTY`). */
export type ArchiveBlocker = { kind: string; name: string; targetId: string };

export function archiveBlockersOf(body: unknown): ArchiveBlocker[] {
  const blockers = (body as { blockers?: unknown } | undefined)?.blockers;
  return Array.isArray(blockers) ? (blockers as ArchiveBlocker[]) : [];
}
