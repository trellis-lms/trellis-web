import {
  workbookRevision,
  workbookQuestionBlocks,
  workbookShareable,
  workbookDependencies,
} from "../workbooks/workbook.sources";
import { workbookView } from "../workbooks/workbook.selectors";
import { INSTRUCTOR_SCOPES } from "@/entities/instructor/model/instructor.constants";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { SESSION_MODES, SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import {
  MATERIAL_STATES,
  MATERIAL_SCANS,
  MATERIAL_LICENSES,
} from "@/entities/instructor/materials/material.constants";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import {
  PACK_ITEM_KINDS as K,
  PACK_ERRORS as E,
  PACK_LIMITS as L,
  PACK_SAFE_PROTOCOLS,
} from "./studyPack.constants";
import type { PackActor, PackItem, PackSources, StudyPack } from "./studyPack.types";
export function safePackUrl(value: string) {
  try {
    const url = new URL(value);
    return PACK_SAFE_PROTOCOLS.some((p) => p === url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}
export function questionShareable(model: InstructorModel, revisionId: string, ownerId: string) {
  const entry = resolveQuestionRevision(model, revisionId);
  const bank = entry && model.questionBanks.find((b) => b.id === entry.question.bankId);
  if (!entry || !bank || bank.scope !== INSTRUCTOR_SCOPES.PERSONAL || bank.ownerId !== ownerId) return false;
  return !questionUsedInExam(model, revisionId);
}
export function questionUsedInExam(model: InstructorModel, revisionId: string): boolean {
  return model.assessmentSessions.some(
    (s) =>
      s.settings.mode === SESSION_MODES.EXAM &&
      s.state !== SESSION_STATES.CANCELLED &&
      (s.source.kind === "course"
        ? s.source.assessmentId &&
          model.courses.some(
            (c) =>
              c.course.slug === s.courseSlug &&
              c.versioning.history.some(
                (v) =>
                  v.id === s.versionId &&
                  v.content.assessments.some(
                    (a) => a.id === s.assessmentId && a.questionRevisionIds.includes(revisionId),
                  ),
              ),
          )
        : s.source.kind === "workbook"
          ? workbookQuestionBlocks(
              workbookRevision(model, s.source.workbookId, s.source.revisionId)?.revision ?? {
                title: "",
                subject: "",
                description: "",
                bankId: "",
                blocks: [],
              },
            ).some((b) => b.revisionId === revisionId)
          : s.source.kind === "standalone" &&
            model.standaloneAssessments.some(
              (d) =>
                d.id === s.source.assessmentId &&
                d.revisions.some(
                  (r) =>
                    "pinnedRevisionId" in s.source &&
                    r.id === s.source.pinnedRevisionId &&
                    r.questionRevisionIds.includes(revisionId),
                ),
            )),
  );
}
export function resolvePackItem(model: InstructorModel, item: PackItem, sources: PackSources) {
  if (item.kind === K.WORKBOOK) {
    const entry = workbookRevision(model, item.workbookId, item.revisionId);
    return entry &&
      !entry.workbook.archived &&
      workbookShareable(model, item.workbookId, item.revisionId, sources)
      ? {
          kind: K.WORKBOOK,
          title: entry.revision.title,
          workbook: entry.workbook,
          revision: entry.revision,
          view: workbookView(model, item.workbookId, item.revisionId, true, sources),
        }
      : null;
  }
  if (item.kind === K.QUESTION) {
    const entry = resolveQuestionRevision(model, item.revisionId);
    return entry
      ? {
          kind: K.QUESTION,
          title: entry.revision.payload.prompt,
          question: entry.revision,
          questionId: entry.question.id,
          bankId: entry.question.bankId,
        }
      : null;
  }
  if (item.kind === K.RESOURCE) {
    const resource = model.learningDocuments.find((d) => d.id === item.resourceId);
    const context = resource?.context;
    const version =
      context?.kind === "personal" ? context.versions.find((v) => v.version === item.version) : undefined;
    return resource &&
      context?.kind === "personal" &&
      !context.withdrawn &&
      resource.state === MATERIAL_STATES.APPROVED &&
      resource.scan === MATERIAL_SCANS.CLEAN &&
      resource.license === MATERIAL_LICENSES.PERMITTED &&
      version &&
      version.sizeBytes <= L.RESOURCE_BYTES &&
      (!version.url || safePackUrl(version.url))
      ? { kind: K.RESOURCE, title: version.name ?? resource.fileName, resource, version }
      : null;
  }
  if (item.kind === K.RECALL) {
    const entry = sources.library.find(
      (e) =>
        (e.id === item.itemId &&
          (e.contentRevision ?? e.revision) === item.revision &&
          e.ownerId === item.ownerId) ||
        (e.id === item.itemId &&
          e.ownerId === item.ownerId &&
          Boolean(e.personal?.versions.some((v) => v.number === item.revision))),
    );
    const shared = sources.sharedRecall?.find((r) => r.id === item.itemId && r.revision === item.revision);
    const pinned = entry?.personal?.versions.find((v) => v.number === item.revision);
    const value = entry
      ? pinned
        ? { ...entry, term: pinned.term, example: pinned.example }
        : entry
      : shared;
    return value ? { kind: K.RECALL, title: value.term, entry: value } : null;
  }
  return null;
}
export function packItemKey(item: PackItem) {
  return item.kind === K.QUESTION
    ? `${item.kind}:${item.revisionId}`
    : item.kind === K.RESOURCE
      ? `${item.kind}:${item.resourceId}:${item.version}`
      : item.kind === K.RECALL
        ? `${item.kind}:${item.itemId}:${item.revision}`
        : `${item.kind}:${item.workbookId}:${item.revisionId}`;
}
export function validatePackItems(
  model: InstructorModel,
  items: PackItem[],
  actor: PackActor,
  sources: PackSources,
  copy?: StudyPack["attribution"],
) {
  const copiedItems = copy
    ? (model.studyPacks.find((p) => p.id === copy.packId)?.versions.find((v) => v.id === copy.revisionId)
        ?.items ?? [])
    : [];
  const copied = (item: PackItem) => copiedItems.some((i) => packItemKey(i) === packItemKey(item));
  if (!items.length || items.length > L.ITEMS || new Set(items.map(packItemKey)).size !== items.length)
    return E.SOURCE;
  for (const item of items) {
    const entry = resolvePackItem(model, item, sources);
    if (!entry) return E.SOURCE;
    if (
      item.kind === K.WORKBOOK &&
      entry.kind === K.WORKBOOK &&
      entry.workbook.ownerId !== actor.userId &&
      !copied(item)
    )
      return E.ACCESS;
    if (item.kind === K.QUESTION && !questionShareable(model, item.revisionId, actor.userId))
      return E.RESTRICTED;
    if (
      entry.kind === K.RESOURCE &&
      entry.resource.context?.kind === "personal" &&
      entry.resource.context.ownerId !== actor.userId &&
      !copied(item)
    )
      return E.ACCESS;
    if (
      item.kind === K.RECALL &&
      item.ownerId !== actor.libraryOwnerId &&
      item.ownerId !== actor.userId &&
      !copied(item)
    )
      return E.ACCESS;
  }
  return null;
}
export function packQuestionIds(
  model: InstructorModel,
  pack: StudyPack,
  revisionId: string,
  sample: boolean,
) {
  const revision = pack.versions.find((v) => v.id === revisionId);
  const ids = [
    ...new Set(
      revision?.items.flatMap((i) =>
        i.kind === K.QUESTION
          ? [i.revisionId]
          : i.kind === K.WORKBOOK
            ? workbookQuestionBlocks(
                workbookRevision(model, i.workbookId, i.revisionId)?.revision ?? {
                  title: "",
                  subject: "",
                  description: "",
                  bankId: "",
                  blocks: [],
                },
              ).map((b) => b.revisionId)
            : [],
      ) ?? [],
    ),
  ];
  return sample
    ? ids
        .filter((id) => resolveQuestionRevision(model, id)?.revision.payload.kind !== QUESTION_KINDS.ESSAY)
        .slice(0, L.GUEST_ITEMS)
    : ids;
}

export function packItemCopyable(model: InstructorModel, item: PackItem, sources: PackSources): boolean {
  const entry = resolvePackItem(model, item, sources);
  if (!entry) return false;
  if (entry.kind === K.RESOURCE) return entry.version.allowCopy;
  if (entry.kind === K.WORKBOOK)
    return workbookDependencies(entry.revision).every((ref) => packItemCopyable(model, ref, sources));
  return true;
}
