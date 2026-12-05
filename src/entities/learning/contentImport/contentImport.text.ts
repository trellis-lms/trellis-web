import { IMPORT_ERRORS as E, IMPORT_LIMITS as L, IMPORT_FIELDS as F } from "./contentImport.constants";
import type { ImportRawRow, ImportIssue } from "./contentImport.types";
const TEXT_FIELDS: Readonly<Record<string, string>> = {
  PROMPT: F.PROMPT,
  POINTS: F.POINTS,
  SUBJECT: F.SUBJECT,
  TOPIC: F.TOPIC,
  LANGUAGE: F.LANGUAGE,
  DIFFICULTY: F.DIFFICULTY,
  EXPLANATION: F.EXPLANATION,
  ANSWER: F.ANSWER,
  ACCEPTED: F.ACCEPTED,
  MANUAL: F.MANUAL,
};
/** Deliberately explicit grammar: unrecognized lines are errors, never guessed question boundaries. */
export function parseImportText(source: string): { rows: ImportRawRow[]; issues: ImportIssue[] } {
  const rows: ImportRawRow[] = [],
    issues: ImportIssue[] = [],
    table = new Map<string, string[][]>();
  let current: ImportRawRow | null = null,
    groupId = "",
    passage = "",
    answerTable = false,
    continuation = "";
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  function finish() {
    if (current) rows.push(current);
    current = null;
    continuation = "";
  }
  for (const [index, rawLine] of lines.entries()) {
    const line = rawLine.trim(),
      location = `line ${index + 1}`;
    if (!line || line.startsWith("#")) continue;
    if (line === "ANSWER_KEY") {
      finish();
      answerTable = true;
      continue;
    }
    if (line === "END_ANSWER_KEY") {
      answerTable = false;
      continue;
    }
    if (answerTable) {
      const match = /^([^:\s]+)\s*:\s*(.+)$/.exec(line);
      if (!match?.[1] || !match[2]) issues.push({ code: E.STRUCTURE, location });
      else table.set(match[1], [...(table.get(match[1]) ?? []), match[2].split(",").map((v) => v.trim())]);
      continue;
    }
    const group = /^GROUP\s+([^\s]+)$/.exec(line);
    if (group?.[1]) {
      finish();
      groupId = group[1];
      passage = "";
      continue;
    }
    if (line === "ENDGROUP") {
      finish();
      groupId = "";
      passage = "";
      continue;
    }
    if (line.startsWith("PASSAGE:") && !current) {
      passage = line.slice("PASSAGE:".length).trimStart();
      continuation = F.PASSAGE;
      continue;
    }
    const question = /^QUESTION\s+([^\s]+)\s+\[([^\]]+)\]$/.exec(line);
    if (question) {
      finish();
      if (rows.length >= L.ROWS) return { rows: [], issues: [{ code: E.ROWS, location }] };
      current = {
        raw: { localId: question[1], kind: question[2], ...(groupId ? { groupId, passage } : {}) },
        groupPassage: groupId && passage ? passage : undefined,
        location,
        issues: [],
        tableAnswers: [],
      };
      continue;
    }
    if (line === "END") {
      finish();
      continue;
    }
    if (line.startsWith("|")) {
      const value = rawLine.slice(rawLine.indexOf("|") + 1).replace(/^ /, "");
      if (!current && continuation === F.PASSAGE) passage += `\n${value}`;
      else if (current && continuation && typeof current.raw[continuation] === "string")
        current.raw[continuation] += `\n${value}`;
      else (current?.issues ?? issues).push({ code: E.STRUCTURE, location });
      continue;
    }
    if (!current) {
      issues.push({ code: E.STRUCTURE, location });
      continue;
    }
    const option = /^([\w-]+)\.\s*(\[correct\]\s*)?(.*)$/.exec(line);
    if (option) {
      const options = Array.isArray(current.raw.options) ? current.raw.options : [];
      current.raw.options = [
        ...options,
        { id: option[1], text: option[3] ?? "", ...(option[2] ? { correct: true } : {}) },
      ];
      continuation = "";
      continue;
    }
    const field = /^([A-Z_]+):\s*(.*)$/.exec(line),
      key = field?.[1] ? TEXT_FIELDS[field[1]] : undefined;
    if (!key) {
      current.issues.push({ code: E.STRUCTURE, location });
      continue;
    }
    if (Object.hasOwn(current.raw, key)) current.issues.push({ code: E.FIELD, location });
    const value = field?.[2] ?? "";
    current.raw[key] =
      key === F.POINTS
        ? Number(value)
        : key === F.MANUAL
          ? value === "true"
            ? true
            : value === "false"
              ? false
              : value
          : key === F.ANSWER
            ? value.split(",").map((v) => v.trim())
            : key === F.ACCEPTED
              ? value.split("|").map((v) => v.trim())
              : value;
    continuation = key;
  }
  finish();
  if (answerTable) issues.push({ code: E.STRUCTURE, location: "ANSWER_KEY" });
  for (const [id, answers] of table) {
    const matches = rows.filter((r) => r.raw.localId === id);
    if (!matches.length) issues.push({ code: E.UNKNOWN, location: `ANSWER_KEY/${id}` });
    for (const row of matches) row.tableAnswers = answers;
  }
  return { rows, issues: rows.length ? issues : [...issues, { code: E.EMPTY, location: "source" }] };
}
