import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { isRichDocument, richTextPlain, RICH_NODE } from "@/ui/editor/richText.document";
import { sumScorePoints } from "../assessment/scoring";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { PACK_ITEM_KINDS } from "../studyPacks/studyPack.constants";
import { resolvePackItem } from "../studyPacks/studyPack.sources";
import { WORKBOOK_BLOCKS as B, WORKBOOK_ERRORS as E, WORKBOOK_LIMITS as L } from "./workbook.constants";
import type { WorkbookDraft, WorkbookInput } from "./workbook.types";
import { workbookAssetList, workbookQuestionBlocks } from "./workbook.sources";
export function validateWorkbook(
  model: InstructorModel,
  draft: WorkbookDraft,
  input: WorkbookInput,
  publishing: boolean,
) {
  const bank = model.questionBanks.find((b) => b.id === draft.bankId);
  if (!bank || !canWriteQuestionBank(input.actor.persona, bank, input.actor.userId))
    return { error: E.ACCESS };
  if (
    !draft.title.trim() ||
    !draft.subject.trim() ||
    draft.title.length > L.TITLE ||
    draft.subject.length > L.TITLE ||
    draft.description.length > L.DESCRIPTION ||
    draft.blocks.length > L.BLOCKS ||
    (publishing && !draft.blocks.length)
  )
    return { error: E.REQUIRED };
  const ids = new Set<string>(),
    questions = new Set<string>(),
    checkIds = new Set<string>(),
    assets = workbookAssetList({
      ...model,
      learningDocuments: model.learningDocuments.filter((d) => d.context?.ownerId === input.actor.userId),
    }).map((a) => a.id);
  for (const block of draft.blocks) {
    if (!block.id || ids.has(block.id)) return { error: E.DUPLICATE, blockId: block.id };
    ids.add(block.id);
    if (
      [B.TEXT, B.PASSAGE, B.TABLE, B.EXPLANATION].some((kind) => kind === block.kind) &&
      "document" in block
    ) {
      if (
        !isRichDocument(block.document, assets) ||
        (publishing && !richTextPlain(block.document).trim() && block.kind !== B.TABLE) ||
        (block.kind === B.TABLE &&
          publishing &&
          !block.document.content.some((n) => n.type === RICH_NODE.TABLE))
      )
        return { error: E.BLOCK, blockId: block.id };
    } else if (block.kind === B.CHECKLIST) {
      if (block.items.some((i) => checkIds.has(i.id))) return { error: E.DUPLICATE, blockId: block.id };
      block.items.forEach((i) => checkIds.add(i.id));
      if (
        block.items.length > L.CHECKS ||
        (publishing &&
          (!block.items.length ||
            block.items.some((i) => !i.id.trim() || !i.label.trim() || i.label.length > L.LABEL) ||
            new Set(block.items.map((i) => i.id)).size !== block.items.length))
      )
        return { error: E.BLOCK, blockId: block.id };
    } else if (block.kind === B.QUESTION || block.kind === B.OPEN) {
      const q = resolveQuestionRevision(model, block.revisionId);
      if (
        !q ||
        q.question.bankId !== bank.id ||
        questions.has(block.revisionId) ||
        (block.kind === B.OPEN && q.revision.payload.kind !== QUESTION_KINDS.ESSAY)
      )
        return { error: E.SOURCE, blockId: block.id };
      questions.add(block.revisionId);
      if (q.revision.payload.kind === QUESTION_KINDS.ESSAY && publishing) {
        const rubric = model.gradingRubrics.find(
          (r) => r.id === block.rubricId && r.questionRevisionId === block.revisionId,
        );
        if (!rubric || sumScorePoints(rubric.criteria.map((c) => c.max)) !== q.revision.payload.points)
          return { error: E.RUBRIC, blockId: block.id };
      }
    } else if (block.kind === B.RUBRIC) {
      if (
        !model.gradingRubrics.some(
          (r) =>
            r.id === block.rubricId &&
            workbookQuestionBlocks(draft).some((b) => b.revisionId === r.questionRevisionId),
        )
      )
        return { error: E.RUBRIC, blockId: block.id };
    } else if (block.kind === B.IMAGE || block.kind === B.RESOURCE) {
      const resource = resolvePackItem(
        model,
        { kind: PACK_ITEM_KINDS.RESOURCE, resourceId: block.resourceId, version: block.version },
        input.sources,
      );
      if (
        !resource ||
        resource.kind !== PACK_ITEM_KINDS.RESOURCE ||
        resource.resource.context?.ownerId !== input.actor.userId ||
        (block.kind === B.IMAGE && (!block.alt.trim() || !resource.version.url))
      )
        return { error: E.SOURCE, blockId: block.id };
    } else if (block.kind === B.RECALL) {
      if (
        (block.ownerId !== input.actor.userId && block.ownerId !== input.actor.libraryOwnerId) ||
        !resolvePackItem(model, { ...block, kind: PACK_ITEM_KINDS.RECALL }, input.sources)
      )
        return { error: E.SOURCE, blockId: block.id };
    } else return { error: E.BLOCK, blockId: block.id };
  }
  return null;
}
