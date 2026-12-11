import { IMPORT_ERRORS as E, IMPORT_LIMITS as L, IMPORT_SCHEMA_VERSION } from "./contentImport.constants";
import type { ImportRawRow, ImportIssue } from "./contentImport.types";
export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function strings(value: unknown): string[] | null {
  return Array.isArray(value) && value.every((item) => typeof item === "string") ? value : null;
}
export function parseImportJson(source: string): { rows: ImportRawRow[]; issues: ImportIssue[] } {
  let document: unknown;
  try {
    document = JSON.parse(source);
  } catch {
    return { rows: [], issues: [{ code: E.JSON, location: "/" }] };
  }
  if (!record(document) || document.schemaVersion !== IMPORT_SCHEMA_VERSION)
    return { rows: [], issues: [{ code: E.SCHEMA, location: "/schemaVersion" }] };
  if (!Array.isArray(document.questions) || !document.questions.length)
    return { rows: [], issues: [{ code: E.STRUCTURE, location: "/questions" }] };
  if (document.questions.length > L.ROWS)
    return { rows: [], issues: [{ code: E.ROWS, location: "/questions" }] };
  const issues: ImportIssue[] = [];
  if (
    Object.keys(document).some((key) => !["schemaVersion", "questions", "groups", "answerKey"].includes(key))
  )
    issues.push({ code: E.FIELD, location: "/" });
  const groups = new Map<string, string>();
  if (document.groups !== undefined) {
    if (!Array.isArray(document.groups)) issues.push({ code: E.GROUP, location: "/groups" });
    else if (document.groups.length > L.ROWS)
      return { rows: [], issues: [{ code: E.ROWS, location: "/groups" }] };
    else
      for (const [index, group] of document.groups.entries()) {
        if (
          !record(group) ||
          typeof group.id !== "string" ||
          !group.id.trim() ||
          typeof group.passage !== "string" ||
          group.passage.length > L.TEXT_FIELD ||
          groups.has(group.id)
        )
          issues.push({ code: E.GROUP, location: `/groups/${index}` });
        else groups.set(group.id, group.passage);
      }
  }
  const table = document.answerKey;
  if (table !== undefined && !record(table)) issues.push({ code: E.STRUCTURE, location: "/answerKey" });
  const knownIds = new Set(
    document.questions.flatMap((q: unknown) =>
      record(q) && typeof q.localId === "string" ? [q.localId] : [],
    ),
  );
  if (record(table))
    for (const key of Object.keys(table))
      if (!knownIds.has(key) || strings(table[key]) === null)
        issues.push({ code: E.UNKNOWN, location: `/answerKey/${key}` });
  const rows = document.questions.map((value: unknown, index: number): ImportRawRow => {
    const raw = record(value) ? { ...value } : {};
    const location = `/questions/${index}`,
      rowIssues: ImportIssue[] = [];
    if (!record(value)) rowIssues.push({ code: E.STRUCTURE, location });
    if (raw.groupId !== undefined) {
      const passage = typeof raw.groupId === "string" ? groups.get(raw.groupId) : undefined;
      if (passage === undefined || (raw.passage !== undefined && raw.passage !== passage))
        rowIssues.push({ code: E.GROUP, location: `${location}/groupId` });
      else raw.passage = passage;
    }
    const answers =
      record(table) && typeof raw.localId === "string" && Object.hasOwn(table, raw.localId)
        ? strings(table[raw.localId])
        : null;
    return {
      raw,
      groupPassage: typeof raw.groupId === "string" ? groups.get(raw.groupId) : undefined,
      location,
      issues: rowIssues,
      tableAnswers: answers ? [answers] : [],
    };
  });
  return { rows, issues };
}
