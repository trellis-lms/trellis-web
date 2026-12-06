import { workbookDependencies } from "../workbooks/workbook.sources";
import { createQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { applyQuestionCommand } from "@/entities/instructor/questions/questionAuthoring.preview";
import { QUESTION_ACTIONS } from "@/entities/instructor/questions/questionAuthoring.constants";
import { INSTRUCTOR_PERSONAS, INSTRUCTOR_OUTCOMES } from "@/entities/instructor/model/instructor.constants";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import {
  PACK_ACTIONS as A,
  PACK_ERRORS as E,
  PACK_IDS,
  PACK_LIMITS as L,
  PACK_ITEM_KINDS as K,
  PACK_LICENSES,
} from "./studyPack.constants";
import { validatePackItems, resolvePackItem } from "./studyPack.sources";
import { activeShareRevision } from "./studyPack.selectors";
import type { PackActor, PackCommand, PackSources, PackResult, StudyPack, PackItem } from "./studyPack.types";
export function applyStudyPack(
  model: InstructorModel,
  command: PackCommand,
  actor: PackActor,
  sources: PackSources,
): PackResult {
  if (!actor.available || actor.guest || !actor.userId || !Number.isFinite(Date.parse(actor.now)))
    return { ok: false, error: E.ACCESS };
  if (command.kind === A.REMOVE_SAVED)
    return {
      ok: true,
      model: {
        ...model,
        savedPacks: model.savedPacks.filter((s) => s.id !== command.savedId || s.ownerId !== actor.userId),
      },
    };
  if (command.kind === A.SAVE_SHARED || command.kind === A.COPY) {
    const access = activeShareRevision(model, command.token);
    if (!access) return { ok: false, error: E.REVOKED };
    if (access.revision.items.some((i) => !resolvePackItem(model, i, sources)))
      return { ok: false, error: E.SOURCE };
    if (command.kind === A.SAVE_SHARED) {
      if (model.savedPacks.some((s) => s.ownerId === actor.userId && s.shareId === access.share.id))
        return { ok: true, model, packId: access.pack.id };
      return {
        ok: true,
        packId: access.pack.id,
        model: {
          ...model,
          savedPacks: [
            ...model.savedPacks,
            {
              id: `${access.share.id}:${actor.userId}`,
              ownerId: actor.userId,
              packId: access.pack.id,
              revisionId: access.revision.id,
              shareId: access.share.id,
              title: access.revision.title,
              at: actor.now,
            },
          ],
        },
      };
    }
    if (
      !access.share.allowCopy ||
      access.revision.items.some((i) => {
        const r = resolvePackItem(model, i, sources);
        return (
          (r?.kind === K.RESOURCE && !r.version.allowCopy) ||
          (r?.kind === K.WORKBOOK &&
            workbookDependencies(r.revision).some((ref) => {
              const dep = resolvePackItem(model, ref, sources);
              return dep?.kind === K.RESOURCE && !dep.version.allowCopy;
            }))
        );
      })
    )
      return { ok: false, error: E.RIGHTS };
    const previous = model.studyPacks.find(
      (p) =>
        p.ownerId === actor.userId &&
        p.attribution?.packId === access.pack.id &&
        p.attribution.revisionId === access.revision.id,
    );
    if (previous) return { ok: true, model, packId: previous.id };
    let next = model;
    const items: PackItem[] = [];
    const commandActor = {
      persona: INSTRUCTOR_PERSONAS.PERSONAL,
      userId: actor.userId,
      displayName: actor.name,
      now: actor.now,
      outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
    };
    const questions = access.revision.items.filter((i) => i.kind === K.QUESTION);
    let bankId = "";
    if (questions.length) {
      const bankResult = createQuestionBank(
        next,
        { name: access.revision.title, subject: access.revision.subject },
        commandActor,
      );
      if (!bankResult.ok) return { ok: false, error: E.SOURCE };
      next = bankResult.model;
      bankId = next.questionBanks.at(-1)?.id ?? "";
    }
    for (const item of access.revision.items) {
      const resolved = resolvePackItem(model, item, sources);
      if (!resolved) return { ok: false, error: E.SOURCE };
      if (resolved.kind === K.QUESTION) {
        const payload = resolved.question.payload;
        const created = applyQuestionCommand(
          next,
          {
            kind: QUESTION_ACTIONS.CREATE,
            bankId,
            courseSlug: null,
            creationKey: `${access.share.id}:${actor.userId}:${resolved.question.id}`,
            value: {
              ...payload,
              points: String(payload.points),
              acceptedAnswersText: payload.acceptedAnswers.join("\n"),
              nextOptionNumber: payload.options.length + 1,
            },
          },
          commandActor,
        );
        if (!created.ok) return { ok: false, error: E.SOURCE };
        next = created.model;
        items.push({ kind: K.QUESTION, revisionId: created.revisionId });
      } else items.push(structuredClone(item));
    }
    const id = `${PACK_IDS.PACK}${next.contentNamespace ? `${next.contentNamespace}:` : ""}${next.studyPacks.length + 1}`;
    const draft = { ...structuredClone(access.revision), items };
    const pack: StudyPack = {
      id,
      ownerId: actor.userId,
      revision: 1,
      archived: false,
      draft,
      versions: [],
      attribution: {
        packId: access.pack.id,
        revisionId: access.revision.id,
        alias: access.revision.publicAlias,
        license: access.share.license,
      },
    };
    return { ok: true, packId: id, model: { ...next, studyPacks: [...next.studyPacks, pack] } };
  }
  if (command.kind === A.SAVE) {
    const current = command.packId
      ? model.studyPacks.find((p) => p.id === command.packId && p.ownerId === actor.userId && !p.archived)
      : undefined;
    if (command.packId && !current) return { ok: false, error: E.ACCESS };
    if ((current?.revision ?? 0) !== command.expectedRevision) return { ok: false, error: E.STALE };
    const d = command.draft;
    if (
      !d.title.trim() ||
      d.title.length > L.TITLE ||
      !d.subject.trim() ||
      d.subject.length > L.SUBJECT ||
      !d.publicAlias.trim() ||
      d.publicAlias.length > L.ALIAS ||
      d.topics.some((t) => !t.trim() || t.length > L.TOPIC)
    )
      return { ok: false, error: E.REQUIRED };
    const error = validatePackItems(model, d.items, actor, sources, current?.attribution);
    if (error) return { ok: false, error };
    const pack: StudyPack = {
      ...(current ?? {
        id: `${PACK_IDS.PACK}${model.studyPacks.length + 1}`,
        ownerId: actor.userId,
        archived: false,
        versions: [],
      }),
      revision: (current?.revision ?? 0) + 1,
      draft: structuredClone(d),
    };
    return {
      ok: true,
      packId: pack.id,
      model: {
        ...model,
        studyPacks: current
          ? model.studyPacks.map((p) => (p === current ? pack : p))
          : [...model.studyPacks, pack],
      },
    };
  }
  if (command.kind === A.REVOKE) {
    const share = model.packShares.find((s) => s.id === command.shareId);
    const pack = share && model.studyPacks.find((p) => p.id === share.packId && p.ownerId === actor.userId);
    if (!share || !pack) return { ok: false, error: E.ACCESS };
    if (pack.revision !== command.expectedRevision) return { ok: false, error: E.STALE };
    return {
      ok: true,
      packId: pack.id,
      model: {
        ...model,
        studyPacks: model.studyPacks.map((p) => (p === pack ? { ...p, revision: p.revision + 1 } : p)),
        packShares: model.packShares.map((s) => (s === share ? { ...s, revoked: true } : s)),
      },
    };
  }
  if (command.kind !== A.PUBLISH && command.kind !== A.SHARE && command.kind !== A.ARCHIVE)
    return { ok: false, error: E.REQUIRED };
  const pack = model.studyPacks.find(
    (p) => p.id === command.packId && p.ownerId === actor.userId && !p.archived,
  );
  if (!pack) return { ok: false, error: E.ACCESS };
  if (pack.revision !== command.expectedRevision) return { ok: false, error: E.STALE };
  if (!command.rightsConfirmed) return { ok: false, error: E.RIGHTS };
  if (command.kind === A.ARCHIVE)
    return {
      ok: true,
      packId: pack.id,
      model: {
        ...model,
        studyPacks: model.studyPacks.map((p) =>
          p === pack ? { ...p, archived: true, revision: p.revision + 1 } : p,
        ),
        packShares: model.packShares.map((s) => (s.packId === pack.id ? { ...s, revoked: true } : s)),
      },
    };
  const error = validatePackItems(
    model,
    command.kind === A.PUBLISH
      ? pack.draft.items
      : (pack.versions.find((v) => v.id === command.revisionId)?.items ?? []),
    actor,
    sources,
    pack.attribution,
  );
  if (error) return { ok: false, error };
  if (command.kind === A.PUBLISH) {
    const version = {
      ...structuredClone(pack.draft),
      id: `${pack.id}:v${pack.versions.length + 1}`,
      number: pack.versions.length + 1,
      at: actor.now,
    };
    return {
      ok: true,
      packId: pack.id,
      model: {
        ...model,
        studyPacks: model.studyPacks.map((p) =>
          p === pack ? { ...p, revision: p.revision + 1, versions: [...p.versions, version] } : p,
        ),
        questionBank: model.questionBank.map((q) => ({
          ...q,
          revisions: q.revisions.map((r) =>
            version.items.some((i) => i.kind === K.QUESTION && i.revisionId === r.id)
              ? { ...r, sealed: true }
              : r,
          ),
        })),
      },
    };
  }
  if (
    !command.token.trim() ||
    model.packShares.some((s) => s.token === command.token) ||
    !Object.values(PACK_LICENSES).includes(command.license)
  )
    return { ok: false, error: E.REQUIRED };
  const share = {
    id: `${PACK_IDS.SHARE}${command.token}`,
    token: command.token,
    packId: pack.id,
    revisionId: command.revisionId,
    license: command.license,
    allowCopy: command.allowCopy,
    revoked: false,
    at: actor.now,
  };
  return {
    ok: true,
    packId: pack.id,
    shareId: share.id,
    model: {
      ...model,
      studyPacks: model.studyPacks.map((p) => (p === pack ? { ...p, revision: p.revision + 1 } : p)),
      packShares: [...model.packShares, share],
    },
  };
}
