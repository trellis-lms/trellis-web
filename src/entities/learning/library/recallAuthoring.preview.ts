import type { LearnerPreviewModel } from "../preview/learnerPreview.types";
import type { PrepActor } from "../personalization/examPrep.types";
import { PREP_ERRORS as E, PREP_LIMITS as L } from "../personalization/examPrep.constants";

import {
  PERSONAL_RECALL_KIND,
  RECALL_AUTHOR_ACTIONS as A,
  RECALL_FORMS,
  type RecallAuthorCommand,
} from "./recallAuthoring.types";
import type { PracticeEntry } from "./practiceLibrary.types";
const RECALL_ID_PREFIX = "personal-recall-";
export function applyRecallAuthoring(
  model: LearnerPreviewModel,
  command: RecallAuthorCommand,
  actor: PrepActor,
) {
  const fail = (error: (typeof E)[keyof typeof E]) => ({ ok: false as const, error });
  if (!actor.available || actor.guest) return fail(E.ACCESS);
  if (!command.commandId.trim()) return fail(E.REQUIRED);
  const signature = JSON.stringify(command),
    receipt = model.prepReceipts.find((r) => r.id === command.commandId && r.ownerId === actor.userId);
  if (receipt)
    return receipt.signature === signature
      ? { ok: true as const, model, itemId: receipt.itemId }
      : fail(E.CONFLICT);
  const existing = command.itemId
    ? model.library.find((e) => e.id === command.itemId && e.ownerId === actor.userId && e.personal)
    : undefined;
  if (command.itemId && !existing) return fail(E.ACCESS);
  if ((existing?.revision ?? 0) !== command.expectedRevision) return fail(E.STALE);
  let library = model.library;
  const id = existing?.id ?? RECALL_ID_PREFIX + command.commandId;
  if (command.kind === A.REMOVE) library = library.filter((e) => e !== existing);
  else {
    const d = structuredClone(command.draft);
    if (
      !d.subject.trim() ||
      !d.prompt.trim() ||
      d.prompt.length > L.NOTE ||
      d.answer.length > L.NOTE ||
      d.subject.length > L.TITLE ||
      !Object.values(RECALL_FORMS).includes(d.form)
    )
      return fail(E.REQUIRED);
    let term = d.prompt,
      meaning = d.answer;
    if (d.form === RECALL_FORMS.HIDDEN) {
      const hidden = [...d.prompt.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1] ?? "");
      if (!hidden.length) return fail(E.REQUIRED);
      term = d.prompt.replace(/\[\[([^\]]+)\]\]/g, "_____");
      meaning = hidden.join(" · ");
    }
    if (d.form === RECALL_FORMS.ORDERED) {
      if (
        d.steps.length < 2 ||
        d.steps.length > L.TAGS ||
        d.steps.some((s) => !s.trim() || s.length > L.TITLE)
      )
        return fail(E.REQUIRED);
      meaning = d.steps.map((s, i) => String(i + 1) + ". " + s).join("\n");
    }
    if (!meaning.trim()) return fail(E.REQUIRED);
    const version = (existing?.personal?.contentRevision ?? 0) + 1;
    const entry: PracticeEntry = {
      id,
      identity: id,
      kind: PERSONAL_RECALL_KIND,
      term,
      meaning,
      example: meaning,
      ownerId: actor.userId,
      savedAt: existing?.savedAt ?? actor.now,
      dueAt: actor.now,
      personalNote: existing?.personalNote ?? "",
      revision: (existing?.revision ?? 0) + 1,
      contentRevision: version,
      personal: {
        contentRevision: version,
        versions: [
          ...(existing?.personal?.versions ?? []),
          { ...d, number: version, term, meaning, example: meaning },
        ],
      },
    };
    library = [...library.filter((e) => e !== existing), entry];
  }
  return {
    ok: true as const,
    itemId: id,
    model: {
      ...model,
      library,
      recallLog:
        command.kind === A.REMOVE
          ? model.recallLog.filter((log) => log.itemId !== id || log.ownerId !== actor.userId)
          : model.recallLog,
      revision: model.revision + 1,
      prepReceipts: [
        ...model.prepReceipts.filter(
          (receipt) => command.kind !== A.REMOVE || receipt.itemId !== id || receipt.ownerId !== actor.userId,
        ),
        { id: command.commandId, ownerId: actor.userId, signature, itemId: id },
      ],
    },
  };
}
