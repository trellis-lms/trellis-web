import { LIBRARY_ACTIONS as A, LIBRARY_NOTE_LIMIT } from "./practiceLibrary.constants";
import {
  LEARNER_IDENTITIES,
  LEARNER_PERSONAS,
  LEARNER_ERRORS as E,
  LEARNER_OUTCOMES as O,
  LEARNER_NOW,
} from "../preview/learnerPreview.constants";
import type {
  LearnerAccess,
  LearnerOutcome,
  LearnerPersona,
  LearnerPreviewModel,
} from "../preview/learnerPreview.types";
import { learnerCanReadSource } from "../preview/learnerPreview.selectors";
import { PRACTICE_CANDIDATES } from "./practiceLibrary.fixtures";
import type { LibraryCommand, LibraryResult } from "./practiceLibrary.types";
export function applyLibraryCommand(
  model: LearnerPreviewModel,
  command: LibraryCommand,
  persona: LearnerPersona,
  access: LearnerAccess,
  outcome: LearnerOutcome,
): { model: LearnerPreviewModel; result: LibraryResult } {
  const fail = (error: (typeof E)[keyof typeof E]) => ({ model, result: { ok: false as const, error } });
  const ownerId = LEARNER_IDENTITIES[persona].id;
  if (persona === LEARNER_PERSONAS.NONE) return fail(E.NOT_FOUND);
  if (command.kind === A.SAVE) {
    const candidate = PRACTICE_CANDIDATES.find((item) => item.identity === command.identity);
    const source = model.sources.find((item) => item.id === candidate?.sourceId);
    if (!candidate || !source || !learnerCanReadSource(model, persona, access, source))
      return fail(E.NOT_FOUND);
    const existing = model.library.find(
      (item) =>
        item.ownerId === ownerId &&
        item.identity === candidate.identity &&
        item.kind === candidate.kind &&
        item.language === candidate.language,
    );
    if (existing) return { model, result: { ok: true, id: existing.id, duplicate: true } };
    if (outcome !== O.SUCCESS) return fail(outcome);
    const entry = {
      ...candidate,
      id: `saved-${ownerId}-${candidate.identity}`,
      ownerId,
      savedAt: LEARNER_NOW,
      personalNote: "",
      dueAt: LEARNER_NOW,
      revision: 1,
    };
    return {
      model: { ...model, library: [...model.library, entry], revision: model.revision + 1 },
      result: { ok: true, id: entry.id },
    };
  }
  const entry = model.library.find((item) => item.id === command.id && item.ownerId === ownerId);
  if (!entry) return fail(E.NOT_FOUND);
  if (entry.revision !== command.revision) return fail(E.CONFLICT);
  if (command.kind === A.NOTE && command.note.trim().length > LIBRARY_NOTE_LIMIT) return fail(E.REQUIRED);
  if (outcome !== O.SUCCESS) return fail(outcome);
  return {
    model: {
      ...model,
      revision: model.revision + 1,
      library:
        command.kind === A.REMOVE
          ? model.library.filter((item) => item.id !== entry.id)
          : model.library.map((item) =>
              item.id === entry.id
                ? {
                    ...item,
                    contentRevision: item.contentRevision ?? item.revision,
                    personalNote: command.note.trim(),
                    revision: item.revision + 1,
                  }
                : item,
            ),
    },
    result: { ok: true, id: entry.id },
  };
}
