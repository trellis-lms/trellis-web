import { record } from "../contentImport/contentImport.json";
import { isRichDocument } from "@/ui/editor/richText.document";
import type { GradingRubric } from "@/entities/instructor/grading/grading.types";
import { scoreUnits } from "../assessment/scoring";
import { PACK_IDS } from "../studyPacks/studyPack.constants";
import { WORKBOOK_BLOCKS as B, WORKBOOK_LIMITS as L } from "./workbook.constants";
import type { Workbook, WorkbookBlock } from "./workbook.types";
export type WorkbookPublication = { workbook: Workbook; rubrics: GradingRubric[] };
function block(value: unknown): WorkbookBlock | null {
  if (!record(value) || typeof value.id !== "string") return null;
  const id = value.id;
  if (
    (value.kind === B.TEXT ||
      value.kind === B.PASSAGE ||
      value.kind === B.TABLE ||
      value.kind === B.EXPLANATION) &&
    isRichDocument(value.document)
  )
    return { id, kind: value.kind, document: value.document };
  if (
    (value.kind === B.QUESTION || value.kind === B.OPEN) &&
    typeof value.revisionId === "string" &&
    (value.rubricId === undefined || typeof value.rubricId === "string")
  )
    return { id, kind: value.kind, revisionId: value.revisionId, rubricId: value.rubricId };
  if (value.kind === B.RUBRIC && typeof value.rubricId === "string")
    return { id, kind: value.kind, rubricId: value.rubricId };
  if (
    (value.kind === B.RESOURCE || value.kind === B.IMAGE) &&
    typeof value.resourceId === "string" &&
    typeof value.version === "number" &&
    Number.isInteger(value.version)
  )
    return value.kind === B.RESOURCE
      ? { id, kind: value.kind, resourceId: value.resourceId, version: value.version }
      : typeof value.alt === "string"
        ? { id, kind: value.kind, resourceId: value.resourceId, version: value.version, alt: value.alt }
        : null;
  if (value.kind === B.RECALL && typeof value.itemId === "string" && typeof value.revision === "number")
    return {
      id,
      kind: value.kind,
      itemId: value.itemId,
      revision: value.revision,
      ownerId: PACK_IDS.PUBLIC_OWNER,
    };
  if (value.kind === B.CHECKLIST && Array.isArray(value.items) && value.items.length <= L.CHECKS) {
    const items = value.items.flatMap((v: unknown) =>
      record(v) && typeof v.id === "string" && typeof v.label === "string"
        ? [{ id: v.id, label: v.label }]
        : [],
    );
    return items.length === value.items.length ? { id, kind: value.kind, items } : null;
  }
  return null;
}
export function decodeWorkbookPublications(value: unknown): WorkbookPublication[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > L.BLOCKS) return null;
  const result: WorkbookPublication[] = [];
  for (const v of value) {
    if (!record(v) || !record(v.workbook) || !Array.isArray(v.workbook.versions) || !Array.isArray(v.rubrics))
      return null;
    const w = v.workbook,
      version = v.workbook.versions[0];
    if (
      typeof w.id !== "string" ||
      !record(version) ||
      typeof version.id !== "string" ||
      typeof version.number !== "number" ||
      !Number.isInteger(version.number) ||
      typeof version.at !== "string" ||
      typeof version.title !== "string" ||
      version.title.length > L.TITLE ||
      typeof version.subject !== "string" ||
      typeof version.description !== "string" ||
      version.description.length > L.DESCRIPTION ||
      typeof version.bankId !== "string" ||
      !Array.isArray(version.blocks) ||
      version.blocks.length > L.BLOCKS
    )
      return null;
    const blocks = version.blocks.map(block);
    if (blocks.some((b) => !b) || new Set(blocks.map((b) => b?.id)).size !== blocks.length) return null;
    const revision = {
      id: version.id,
      number: version.number,
      at: version.at,
      title: version.title,
      subject: version.subject,
      description: version.description,
      bankId: version.bankId,
      blocks: blocks.filter((b) => b !== null),
    };
    const rubrics: GradingRubric[] = [];
    for (const r of v.rubrics) {
      if (
        !record(r) ||
        typeof r.id !== "string" ||
        typeof r.number !== "number" ||
        typeof r.questionRevisionId !== "string" ||
        !Array.isArray(r.criteria) ||
        r.criteria.length > L.CRITERIA
      )
        return null;
      const criteria = r.criteria.flatMap((c: unknown) =>
        record(c) &&
        typeof c.id === "string" &&
        typeof c.label === "string" &&
        typeof c.description === "string" &&
        typeof c.max === "number" &&
        scoreUnits(c.max) !== null &&
        c.max > 0
          ? [{ id: c.id, label: c.label, description: c.description, max: c.max }]
          : [],
      );
      if (
        !criteria.length ||
        criteria.length !== r.criteria.length ||
        new Set(criteria.map((c) => c.id)).size !== criteria.length
      )
        return null;
      rubrics.push({ id: r.id, number: r.number, questionRevisionId: r.questionRevisionId, criteria });
    }
    result.push({
      workbook: {
        id: w.id,
        ownerId: PACK_IDS.PUBLIC_OWNER,
        archived: false,
        revision: version.number,
        draft: revision,
        versions: [revision],
      },
      rubrics,
    });
  }
  return result;
}
