import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { richAssetIds } from "@/ui/editor/richText.document";
import { scoreUnits } from "../assessment/scoring";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { PACK_ITEM_KINDS } from "../studyPacks/studyPack.constants";
import { resolvePackItem, questionShareable } from "../studyPacks/studyPack.sources";
import type { PackItem, PackSources } from "../studyPacks/studyPack.types";
import { WORKBOOK_BLOCKS as B, WORKBOOK_LIMITS as L } from "./workbook.constants";
import type {
  WorkbookDraft,
  WorkbookRevision,
  WorkbookAssessmentSource,
  WorkbookProgress,
  WorkbookBlock,
} from "./workbook.types";
export function workbookRevision(model: InstructorModel, id: string, revisionId: string) {
  const workbook = model.workbooks.find((w) => w.id === id);
  const revision = workbook?.versions.find((v) => v.id === revisionId);
  return workbook && revision ? { workbook, revision } : null;
}
export function workbookQuestionBlocks(revision: WorkbookRevision | WorkbookDraft) {
  return revision.blocks.filter(
    (b): b is Extract<WorkbookBlock, { revisionId: string }> => b.kind === B.QUESTION || b.kind === B.OPEN,
  );
}
export function workbookAssetList(model: InstructorModel) {
  return model.learningDocuments.flatMap(
    (d) =>
      d.context?.versions.flatMap((v) => {
        const entry = resolvePackItem(
          model,
          { kind: PACK_ITEM_KINDS.RESOURCE, resourceId: d.id, version: v.version },
          { library: [] },
        );
        return entry?.kind === PACK_ITEM_KINDS.RESOURCE && v.url
          ? [{ id: d.id + ":" + v.version, title: v.name ?? d.fileName, src: v.url, available: true }]
          : [];
      }) ?? [],
  );
}
export function workbookReadable(
  model: InstructorModel,
  id: string,
  revisionId: string,
  userId: string,
  shareId?: string,
) {
  const entry = workbookRevision(model, id, revisionId);
  if (!entry || entry.workbook.archived) return false;
  if (entry.workbook.ownerId === userId) return true;
  return model.studyPacks.some(
    (p) =>
      !p.archived &&
      ((p.ownerId === userId && Boolean(p.attribution)) ||
        model.packShares.some(
          (s) =>
            !s.revoked &&
            s.id === shareId &&
            s.packId === p.id &&
            p.versions.some(
              (v) =>
                v.id === s.revisionId &&
                v.items.some(
                  (i) =>
                    i.kind === PACK_ITEM_KINDS.WORKBOOK && i.workbookId === id && i.revisionId === revisionId,
                ),
            ),
        )) &&
      (p.ownerId === userId
        ? p.draft.items.some(
            (i) => i.kind === PACK_ITEM_KINDS.WORKBOOK && i.workbookId === id && i.revisionId === revisionId,
          )
        : true),
  );
}
export function workbookShareable(
  model: InstructorModel,
  id: string,
  revisionId: string,
  sources: PackSources,
): boolean {
  const entry = workbookRevision(model, id, revisionId);
  if (!entry || entry.workbook.archived) return false;
  return (
    workbookDependencies(entry.revision).every((item) =>
      item.kind === PACK_ITEM_KINDS.QUESTION
        ? questionShareable(model, item.revisionId, entry.workbook.ownerId)
        : Boolean(resolvePackItem(model, item, sources)),
    ) &&
    entry.revision.blocks.every((b) =>
      b.kind === B.QUESTION || b.kind === B.OPEN
        ? questionShareable(model, b.revisionId, entry.workbook.ownerId)
        : b.kind === B.RESOURCE || b.kind === B.IMAGE
          ? Boolean(
              resolvePackItem(
                model,
                { kind: PACK_ITEM_KINDS.RESOURCE, resourceId: b.resourceId, version: b.version },
                sources,
              ),
            )
          : b.kind === B.RECALL
            ? Boolean(resolvePackItem(model, { ...b, kind: PACK_ITEM_KINDS.RECALL }, sources))
            : true,
    )
  );
}
export function workbookSnapshot(model: InstructorModel, source: WorkbookAssessmentSource) {
  const entry = workbookRevision(model, source.workbookId, source.revisionId);
  if (!entry) return null;
  const blocks = workbookQuestionBlocks(entry.revision),
    bank = model.questionBanks.find((b) => b.id === entry.revision.bankId);
  if (!bank) return null;
  return {
    title: entry.revision.title,
    questionRevisionIds: blocks.map((b) => b.revisionId),
    pointUnits: Object.fromEntries(
      blocks.map((b) => {
        const p = resolveQuestionRevision(model, b.revisionId)?.revision.payload;
        return [
          b.revisionId,
          source.practiceOwnerId && p?.kind === QUESTION_KINDS.ESSAY ? 0 : (scoreUnits(p?.points ?? 0) ?? 0),
        ];
      }),
    ),
    rubricIds: Object.fromEntries(blocks.flatMap((b) => (b.rubricId ? [[b.revisionId, b.rubricId]] : []))),
    ownerId: entry.workbook.ownerId,
    scope: bank.scope,
  };
}
export function validWorkbookProgress(
  model: InstructorModel,
  source: WorkbookAssessmentSource,
  value: WorkbookProgress,
) {
  const entry = workbookRevision(model, source.workbookId, source.revisionId);
  if (!entry) return false;
  const checks = entry.revision.blocks.flatMap((b) =>
    b.kind === B.CHECKLIST ? b.items.map((i) => i.id) : [],
  );
  if (
    value.checks.length > checks.length ||
    new Set(value.checks).size !== value.checks.length ||
    value.checks.some((id) => !checks.includes(id)) ||
    new Set(value.selfReviews.map((r) => r.rubricId)).size !== value.selfReviews.length
  )
    return false;
  return value.selfReviews.every((review) => {
    const rubric = model.gradingRubrics.find(
      (r) =>
        r.id === review.rubricId &&
        entry.revision.blocks.some(
          (b) =>
            (b.kind === B.RUBRIC && b.rubricId === r.id) ||
            ((b.kind === B.OPEN || b.kind === B.QUESTION) && b.rubricId === r.id),
        ),
    );
    return (
      rubric &&
      review.criteria.length === rubric.criteria.length &&
      new Set(review.criteria.map((c) => c.criterionId)).size === rubric.criteria.length &&
      review.criteria.every(
        (c) =>
          rubric.criteria.some((r) => r.id === c.criterionId) &&
          ["notAssessed", "partial", "met"].includes(c.state) &&
          c.note.length <= L.NOTE,
      )
    );
  });
}

export function workbookDependencies(revision: WorkbookRevision): PackItem[] {
  return revision.blocks.flatMap((b): PackItem[] => {
    if (b.kind === B.QUESTION || b.kind === B.OPEN)
      return [{ kind: PACK_ITEM_KINDS.QUESTION, revisionId: b.revisionId }];
    if (b.kind === B.IMAGE || b.kind === B.RESOURCE)
      return [{ kind: PACK_ITEM_KINDS.RESOURCE, resourceId: b.resourceId, version: b.version }];
    if (b.kind === B.RECALL)
      return [{ kind: PACK_ITEM_KINDS.RECALL, itemId: b.itemId, revision: b.revision, ownerId: b.ownerId }];
    return "document" in b
      ? richAssetIds(b.document).flatMap((id) => {
          const split = id.lastIndexOf(":");
          const version = Number(id.slice(split + 1));
          return split > 0 && Number.isInteger(version)
            ? [{ kind: PACK_ITEM_KINDS.RESOURCE, resourceId: id.slice(0, split), version }]
            : [];
        })
      : [];
  });
}
