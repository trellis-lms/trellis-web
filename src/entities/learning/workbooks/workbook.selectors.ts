import { richAssetIds } from "@/ui/editor/richText.document";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { PackSources } from "../studyPacks/studyPack.types";
import { resolvePackItem } from "../studyPacks/studyPack.sources";
import { PACK_ITEM_KINDS as K } from "../studyPacks/studyPack.constants";
import { WORKBOOK_BLOCKS as B } from "./workbook.constants";
import { workbookRevision, workbookAssetList } from "./workbook.sources";
import type { WorkbookBlockView, WorkbookView } from "./workbook.types";
/** Only instructional blocks and supplied rubric definitions; question answer keys stay in runtime. */
export function workbookView(
  model: InstructorModel,
  id: string,
  revisionId: string,
  reveal: boolean,
  sources: PackSources = { library: [] },
): WorkbookView | undefined {
  const entry = workbookRevision(model, id, revisionId);
  if (!entry) return undefined;
  return {
    id,
    revisionId,
    title: entry.revision.title,
    subject: entry.revision.subject,
    description: entry.revision.description,
    blocks: entry.revision.blocks.map((b): WorkbookBlockView => {
      if ("document" in b)
        return {
          id: b.id,
          kind: b.kind,
          available: b.kind !== B.EXPLANATION || reveal,
          ...(b.kind !== B.EXPLANATION || reveal
            ? {
                document: structuredClone(b.document),
                assets: workbookAssetList(model).filter((a) => richAssetIds(b.document).includes(a.id)),
              }
            : {}),
        };
      if (b.kind === B.CHECKLIST) return { ...structuredClone(b), available: true };
      if (b.kind === B.OPEN || b.kind === B.QUESTION)
        return {
          id: b.id,
          kind: b.kind,
          available: true,
          revisionId: b.revisionId,
          title: resolveQuestionRevision(model, b.revisionId)?.revision.payload.prompt,
          ...(b.rubricId &&
          !entry.revision.blocks.some((block) => block.kind === B.RUBRIC && block.rubricId === b.rubricId)
            ? { rubric: structuredClone(model.gradingRubrics.find((r) => r.id === b.rubricId)) }
            : {}),
        };
      if (b.kind === B.RUBRIC)
        return {
          id: b.id,
          kind: b.kind,
          available: true,
          rubric: structuredClone(model.gradingRubrics.find((r) => r.id === b.rubricId)),
        };
      if (b.kind === B.RECALL) {
        const r = resolvePackItem(model, { ...b, kind: K.RECALL }, sources);
        return {
          id: b.id,
          kind: b.kind,
          available: r?.kind === K.RECALL,
          ...(r?.kind === K.RECALL
            ? { title: r.entry.term, ...(reveal ? { body: r.entry.example } : {}) }
            : {}),
        };
      }
      const r = resolvePackItem(
        model,
        { kind: K.RESOURCE, resourceId: b.resourceId, version: b.version },
        sources,
      );
      return {
        id: b.id,
        kind: b.kind,
        available: r?.kind === K.RESOURCE,
        ...(r?.kind === K.RESOURCE
          ? {
              title: r.title,
              body: r.version.body,
              url: r.version.url,
              ...(b.kind === B.IMAGE ? { alt: b.alt } : {}),
            }
          : {}),
      };
    }),
  };
}
