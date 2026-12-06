import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { PACK_ITEM_KINDS as K, PACK_ERRORS as E } from "./studyPack.constants";
import { resolvePackItem, questionShareable, packItemCopyable } from "./studyPack.sources";
import type { PackActor, PackSources, PackRevision, PackShare, StudyPack } from "./studyPack.types";
export function resolvePackAccess(
  model: InstructorModel,
  actor: PackActor,
  packId: string,
  revisionId: string,
  token?: string,
) {
  const pack = model.studyPacks.find((p) => p.id === packId && !p.archived);
  const revision = pack?.versions.find((v) => v.id === revisionId);
  const share = token
    ? model.packShares.find(
        (s) => s.token === token && s.packId === packId && s.revisionId === revisionId && !s.revoked,
      )
    : undefined;
  return pack && revision && (share || (!actor.guest && pack.ownerId === actor.userId))
    ? { pack, revision, share }
    : null;
}
export function sharedPackView(
  model: InstructorModel,
  token: string,
  actor: PackActor,
  sources: PackSources,
) {
  const share = model.packShares.find((s) => s.token === token && !s.revoked);
  const access = share && resolvePackAccess(model, actor, share.packId, share.revisionId, token);
  return access ? packView(model, access.pack, access.revision, access.share, actor, sources) : null;
}
export function packView(
  model: InstructorModel,
  pack: StudyPack,
  revision: PackRevision,
  share: PackShare | undefined,
  actor: PackActor,
  sources: PackSources,
) {
  const items = revision.items.map((ref, index) => {
    const resolved = resolvePackItem(model, ref, sources);
    const safeQuestion = ref.kind !== K.QUESTION || questionShareable(model, ref.revisionId, pack.ownerId);
    if (!resolved || !safeQuestion) return { order: index + 1, kind: ref.kind, available: false as const };
    if (resolved.kind === K.QUESTION)
      return {
        order: index + 1,
        kind: K.QUESTION,
        available: true as const,
        title: resolved.title,
        revisionId: resolved.question.id,
        questionKind: resolved.question.payload.kind,
      };
    if (resolved.kind === K.WORKBOOK)
      return {
        order: index + 1,
        kind: K.WORKBOOK,
        available: true as const,
        title: resolved.title,
        workbookId: resolved.workbook.id,
        revisionId: resolved.revision.id,
        view: resolved.view,
      };
    if (resolved.kind === K.RESOURCE)
      return {
        order: index + 1,
        kind: K.RESOURCE,
        available: true as const,
        title: resolved.title,
        resourceId: resolved.resource.id,
        version: resolved.version.version,
        resourceKind: resolved.version.kind,
        body: resolved.version.body,
        url: resolved.version.url,
        checksum: resolved.version.checksum,
        sizeBytes: resolved.version.sizeBytes,
        license: resolved.version.license,
      };
    return {
      order: index + 1,
      kind: K.RECALL,
      available: true as const,
      title: resolved.title,
      term: resolved.entry.term,
      example: resolved.entry.example,
    };
  });
  return {
    id: pack.id,
    revisionId: revision.id,
    number: revision.number,
    title: revision.title,
    subject: revision.subject,
    topics: [...revision.topics],
    description: revision.description,
    alias: revision.publicAlias,
    items,
    canCopy:
      !actor.guest &&
      Boolean(share?.allowCopy) &&
      revision.items.every((ref) => packItemCopyable(model, ref, sources)),
    canSave: !actor.guest && pack.ownerId !== actor.userId,
    guest: actor.guest,
    attribution: pack.attribution
      ? {
          alias: pack.attribution.alias,
          revisionId: pack.attribution.revisionId,
          license: pack.attribution.license,
        }
      : undefined,
  };
}
export type PackView = ReturnType<typeof packView>;
export function activeShareRevision(model: InstructorModel, token: string) {
  const share = model.packShares.find((s) => s.token === token && !s.revoked);
  const pack = share && model.studyPacks.find((p) => p.id === share.packId && !p.archived);
  const revision = pack?.versions.find((v) => v.id === share?.revisionId);
  return share && pack && revision ? { share, pack, revision } : null;
}
export function packAccessError() {
  return E.REVOKED;
}
