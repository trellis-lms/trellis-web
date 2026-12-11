import { matchingFromUnknown, orderingFromUnknown } from "../assessment/question.interactions";
import { QUESTION_KINDS as K, QUESTION_DIFFICULTIES } from "../studio/studio.constants";
import type { QuestionPayload } from "../assessment/question.types";
import { validateQuestionPayload, choiceQuestionKind } from "../assessment/question.validation";
import { QUESTION_ERRORS } from "../assessment/question.constants";
import {
  IMPORT_DEFAULTS,
  IMPORT_TEXT_CONTROLS as CTRL,
  IMPORT_ERRORS as E,
  IMPORT_FORMATS,
  IMPORT_LIMITS as L,
  IMPORT_ROW_PREFIX,
} from "./contentImport.constants";
import { parseImportJson, record, strings } from "./contentImport.json";
import { parseImportText } from "./contentImport.text";
import type {
  ImportInput,
  ImportCandidate,
  ImportDraft,
  ImportRawRow,
  ImportRepair,
  ImportIssue,
} from "./contentImport.types";
const ROW_FIELDS = new Set([
  "matching",
  "ordering",
  "localId",
  "kind",
  "prompt",
  "points",
  "difficulty",
  "subject",
  "topic",
  "contentLanguage",
  "groupId",
  "passage",
  "options",
  "answer",
  "acceptedAnswers",
  "explanation",
  "manualGrading",
]);
export function importBytes(source: string): number {
  return new TextEncoder().encode(source).byteLength;
}
export function contentIdentity(payload: QuestionPayload) {
  return JSON.stringify([
    payload.kind,
    payload.prompt.trim().normalize("NFC"),
    payload.passage?.trim().normalize("NFC") ?? "",
    payload.options.map((o) => [o.id, o.text.trim().normalize("NFC")]),
    ...(payload.matching ? [payload.matching.left, payload.matching.right] : []),
    ...(payload.ordering ? [payload.ordering.items] : []),
  ]);
}
function candidate(
  row: ImportRawRow,
  index: number,
  repair: ImportRepair | undefined,
  defaultSubject: string,
): ImportCandidate {
  const location = row.location,
    issues: ImportIssue[] = [...row.issues];
  let raw = row.raw;
  if (repair?.json !== undefined) {
    let value: unknown;
    try {
      value = JSON.parse(repair.json);
    } catch {
      issues.push({ code: E.JSON, location });
    }
    if (record(value)) {
      raw = value;
      issues.length = 0;
    } else issues.push({ code: E.STRUCTURE, location });
  }
  raw = {
    ...raw,
    ...(repair?.points !== undefined ? { points: Number(repair.points) } : {}),
    ...(repair?.topic !== undefined ? { topic: repair.topic } : {}),
    ...(repair?.subject !== undefined ? { subject: repair.subject } : {}),
  };
  const add = (code: ImportIssue["code"], field: string) =>
    issues.push({ code, location: `${location}/${field}` });
  const localId = typeof raw.localId === "string" ? raw.localId : "";
  if (!localId.trim()) add(E.LOCAL_ID, "localId");
  if (Object.keys(raw).some((key) => !ROW_FIELDS.has(key))) add(E.FIELD, "fields");
  const kind = Object.values(K).find((k) => k === raw.kind);
  if (!kind) add(E.KIND, "kind");
  for (const key of ["prompt", "subject", "topic", "contentLanguage", "passage", "groupId", "explanation"])
    if (raw[key] !== undefined && (typeof raw[key] !== "string" || raw[key].length > L.TEXT_FIELD))
      add(E.FIELD, key);
  if (
    raw.contentLanguage !== undefined &&
    (typeof raw.contentLanguage !== "string" ||
      !/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(raw.contentLanguage))
  )
    add(E.FIELD, "contentLanguage");
  if (
    raw.groupId !== undefined &&
    (raw.groupId !== row.raw.groupId || row.groupPassage === undefined || raw.passage !== row.groupPassage)
  )
    add(E.GROUP, "groupId");
  if (raw.manualGrading !== undefined && typeof raw.manualGrading !== "boolean")
    add(E.MANUAL, "manualGrading");
  const options: QuestionPayload["options"] = [],
    inline: string[] = [];
  if (raw.options !== undefined && !Array.isArray(raw.options)) add(E.OPTIONS, "options");
  if (Array.isArray(raw.options))
    for (const [i, option] of raw.options.entries()) {
      if (
        !record(option) ||
        typeof option.id !== "string" ||
        typeof option.text !== "string" ||
        option.text.length > L.TEXT_FIELD ||
        (option.correct !== undefined && typeof option.correct !== "boolean") ||
        Object.keys(option).some((key) => !["id", "text", "correct"].includes(key))
      ) {
        add(E.OPTIONS, `options/${i}`);
        continue;
      }
      options.push({ id: option.id, text: option.text });
      if (option.correct === true) inline.push(option.id);
    }
  const answerSources: ImportCandidate["answerSources"] = [];
  if (inline.length) answerSources.push({ origin: "inline", values: inline });
  if (raw.answer !== undefined) {
    const answer = strings(raw.answer);
    if (!answer) add(E.FIELD, "answer");
    else answerSources.push({ origin: "answer", values: answer });
  }
  if (raw.acceptedAnswers !== undefined) {
    const accepted = strings(raw.acceptedAnswers);
    if (!accepted) add(E.FIELD, "acceptedAnswers");
    else if (kind === K.SHORT_ANSWER) answerSources.push({ origin: "acceptedAnswers", values: accepted });
  }
  if (raw.localId !== row.raw.localId && row.tableAnswers.length && repair?.answer === undefined)
    add(E.UNKNOWN, "localId");
  row.tableAnswers.forEach((values) => answerSources.push({ origin: "answerKey", values }));
  if (repair?.answer !== undefined) answerSources.push({ origin: "reviewed", values: repair.answer });
  const equal = (values: string[]) => JSON.stringify([...values].sort());
  if (repair?.answer === undefined && new Set(answerSources.map((a) => equal(a.values))).size > 1)
    add(E.CONFLICT, "answer");
  const answer = repair?.answer ?? answerSources[0]?.values ?? [];
  if (kind !== K.ESSAY && kind !== K.MATCHING && kind !== K.ORDERING && !answer.length)
    add(E.MISSING, "answer");
  if (
    kind &&
    choiceQuestionKind(kind) &&
    (answer.some((id) => !options.some((o) => o.id === id)) ||
      (kind !== K.MULTI_CHOICE && answer.length !== 1) ||
      new Set(answer).size !== answer.length)
  )
    add(E.UNKNOWN, "answer");
  if (
    raw.difficulty !== undefined &&
    !Object.values(QUESTION_DIFFICULTIES).some((value) => value === raw.difficulty)
  )
    add(E.FIELD, "difficulty");
  if (raw.points !== undefined && typeof raw.points !== "number") add(E.POINTS, "points");
  if (
    kind === K.ESSAY &&
    raw.manualGrading !== true &&
    !(typeof raw.explanation === "string" && raw.explanation.trim())
  )
    add(E.MANUAL, "manualGrading");
  const matching = matchingFromUnknown(raw.matching),
    ordering = orderingFromUnknown(raw.ordering);
  const payload: QuestionPayload | null = kind
    ? {
        kind,
        prompt: typeof raw.prompt === "string" ? raw.prompt : "",
        points: typeof raw.points === "number" ? raw.points : IMPORT_DEFAULTS.POINTS,
        difficulty:
          Object.values(QUESTION_DIFFICULTIES).find((v) => v === raw.difficulty) ??
          QUESTION_DIFFICULTIES.EASY,
        subject: typeof raw.subject === "string" ? raw.subject : defaultSubject,
        ...(typeof raw.topic === "string" ? { topic: raw.topic } : {}),
        ...(typeof raw.contentLanguage === "string" ? { contentLanguage: raw.contentLanguage } : {}),
        ...(typeof raw.passage === "string" ? { passage: raw.passage } : {}),
        ...(typeof raw.groupId === "string" ? { groupId: raw.groupId } : {}),
        ...(kind === K.MATCHING && matching ? { matching } : {}),
        ...(kind === K.ORDERING && ordering ? { ordering } : {}),
        manualGrading: raw.manualGrading === true,
        options,
        correctOptionId: kind === K.SINGLE_CHOICE || kind === K.TRUE_FALSE ? (answer[0] ?? "") : "",
        ...(kind === K.MULTI_CHOICE ? { correctOptionIds: answer } : {}),
        acceptedAnswers: kind === K.SHORT_ANSWER ? answer : [],
        rationale: typeof raw.explanation === "string" ? raw.explanation : "",
      }
    : null;
  if (payload) {
    const error = validateQuestionPayload(payload);
    if (error)
      add(
        error === QUESTION_ERRORS.POINTS
          ? E.POINTS
          : error === QUESTION_ERRORS.OPTIONS
            ? E.OPTIONS
            : E.QUESTION,
        "question",
      );
    if (!choiceQuestionKind(payload.kind) && options.length) add(E.OPTIONS, "options");
  }
  return {
    id: `${IMPORT_ROW_PREFIX}${index + 1}`,
    order: index + 1,
    localId,
    location,
    raw,
    payload,
    issues,
    answerSources,
  };
}
export function parseContentImport(
  input: ImportInput,
  defaultSubject: string,
  existing: QuestionPayload[] = [],
): ImportDraft {
  if (input.source.length > L.SOURCE_BYTES)
    return { rows: [], issues: [{ code: E.SIZE, location: "source" }], bytes: input.source.length };
  const bytes = importBytes(input.source);
  if (bytes > L.SOURCE_BYTES) return { rows: [], issues: [{ code: E.SIZE, location: "source" }], bytes };
  if (!input.source.trim()) return { rows: [], issues: [{ code: E.EMPTY, location: "source" }], bytes };
  if (unsupportedTextControls(input.source))
    return { rows: [], issues: [{ code: E.TYPE, location: "source" }], bytes };
  const source = input.source.replace(/^\uFEFF/, "");
  const parsed =
    input.format === IMPORT_FORMATS.JSON
      ? parseImportJson(source)
      : input.format === IMPORT_FORMATS.TEXT
        ? parseImportText(source)
        : { rows: [], issues: [{ code: E.TYPE, location: "source" }] };
  const rows = parsed.rows.map((row, index) =>
    candidate(row, index, input.repairs[`${IMPORT_ROW_PREFIX}${index + 1}`], defaultSubject),
  );
  const counts = new Map<string, number>(),
    fingerprints = new Set(existing.map(contentIdentity));
  rows.forEach((r) => counts.set(r.localId, (counts.get(r.localId) ?? 0) + 1));
  for (const row of rows) {
    if ((counts.get(row.localId) ?? 0) > 1) row.issues.push({ code: E.DUPLICATE_ID, location: row.location });
    if (row.payload) {
      const fingerprint = contentIdentity(row.payload);
      if (fingerprints.has(fingerprint)) row.issues.push({ code: E.DUPLICATE, location: row.location });
      fingerprints.add(fingerprint);
    }
  }
  return { rows, issues: parsed.issues, bytes };
}

export function unsupportedTextControls(text: string): boolean {
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (code < CTRL.UPPER_BOUND && code !== CTRL.TAB && code !== CTRL.LF && code !== CTRL.CR) return true;
  }
  return false;
}
