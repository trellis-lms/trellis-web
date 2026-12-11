import { QUESTION_KINDS as K } from "../studio/studio.constants";
import { QUESTION_MIN_OPTIONS as MIN, QUESTION_MAX_OPTIONS as MAX } from "./question.constants";
import type { QuestionPayload } from "./question.types";
export type MatchingPair = { leftId: string; rightId: string };
export type MatchingPayload = {
  left: { id: string; text: string }[];
  right: { id: string; text: string }[];
  answer: MatchingPair[];
};
export type OrderingPayload = { items: { id: string; text: string }[]; answer: string[] };
export type StructuredResponse = { pairs?: MatchingPair[]; orderedIds?: string[] };
function validItems(items: { id: string; text: string }[]) {
  return (
    items.length >= MIN &&
    items.length <= MAX &&
    items.every((i) => i.id.trim() && i.text.trim()) &&
    new Set(items.map((i) => i.id)).size === items.length
  );
}
export function validStructuredPayload(payload: QuestionPayload) {
  if (payload.kind === K.MATCHING) {
    const m = payload.matching;
    return Boolean(
      m &&
      validItems(m.left) &&
      validItems(m.right) &&
      m.left.length === m.right.length &&
      m.answer.length === m.left.length &&
      new Set(m.answer.map((p) => p.leftId)).size === m.left.length &&
      new Set(m.answer.map((p) => p.rightId)).size === m.right.length &&
      m.answer.every((p) => m.left.some((i) => i.id === p.leftId) && m.right.some((i) => i.id === p.rightId)),
    );
  }
  if (payload.kind === K.ORDERING) {
    const o = payload.ordering;
    return Boolean(
      o &&
      validItems(o.items) &&
      o.answer.length === o.items.length &&
      new Set(o.answer).size === o.items.length &&
      o.answer.every((id) => o.items.some((i) => i.id === id)),
    );
  }
  return true;
}
export function validStructuredResponse(payload: QuestionPayload, response: StructuredResponse) {
  const pairs = response.pairs ?? [],
    ids = response.orderedIds ?? [];
  if (payload.kind === K.MATCHING)
    return (
      ids.length === 0 &&
      pairs.length <= (payload.matching?.left.length ?? 0) &&
      new Set(pairs.map((p) => p.leftId)).size === pairs.length &&
      new Set(pairs.map((p) => p.rightId)).size === pairs.length &&
      pairs.every(
        (p) =>
          payload.matching?.left.some((i) => i.id === p.leftId) &&
          payload.matching.right.some((i) => i.id === p.rightId),
      )
    );
  if (payload.kind === K.ORDERING)
    return (
      pairs.length === 0 &&
      ids.length <= (payload.ordering?.items.length ?? 0) &&
      new Set(ids).size === ids.length &&
      ids.every((id) => payload.ordering?.items.some((i) => i.id === id))
    );
  return pairs.length === 0 && ids.length === 0;
}
export function structuredAnswerCorrect(payload: QuestionPayload, response: StructuredResponse) {
  if (payload.kind === K.MATCHING)
    return Boolean(
      payload.matching &&
      response.pairs?.length === payload.matching.answer.length &&
      payload.matching.answer.every((p) =>
        response.pairs?.some((r) => r.leftId === p.leftId && r.rightId === p.rightId),
      ),
    );
  return Boolean(
    payload.ordering && JSON.stringify(response.orderedIds ?? []) === JSON.stringify(payload.ordering.answer),
  );
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function items(value: unknown): value is { id: string; text: string }[] {
  return (
    Array.isArray(value) &&
    value.every(
      (v: unknown) =>
        object(v) &&
        typeof v.id === "string" &&
        typeof v.text === "string" &&
        Object.keys(v).every((k) => k === "id" || k === "text"),
    )
  );
}
export function matchingFromUnknown(value: unknown): MatchingPayload | null {
  return object(value) &&
    Object.keys(value).every((k) => ["left", "right", "answer"].includes(k)) &&
    items(value.left) &&
    items(value.right) &&
    Array.isArray(value.answer) &&
    value.answer.every(
      (p: unknown): p is MatchingPair =>
        object(p) &&
        typeof p.leftId === "string" &&
        typeof p.rightId === "string" &&
        Object.keys(p).every((k) => k === "leftId" || k === "rightId"),
    )
    ? { left: value.left, right: value.right, answer: value.answer }
    : null;
}
export function orderingFromUnknown(value: unknown): OrderingPayload | null {
  return object(value) &&
    Object.keys(value).every((k) => k === "items" || k === "answer") &&
    items(value.items) &&
    Array.isArray(value.answer) &&
    value.answer.every((id: unknown): id is string => typeof id === "string")
    ? { items: value.items, answer: value.answer }
    : null;
}

export function structuredResponseText(
  payload: QuestionPayload | undefined,
  response: StructuredResponse,
): string {
  if (payload?.kind === K.MATCHING)
    return (
      response.pairs
        ?.map(
          (p) =>
            `${payload.matching?.left.find((i) => i.id === p.leftId)?.text ?? ""} → ${payload.matching?.right.find((i) => i.id === p.rightId)?.text ?? ""}`,
        )
        .join(" · ") ?? ""
    );
  if (payload?.kind === K.ORDERING)
    return (
      response.orderedIds
        ?.map((id) => payload.ordering?.items.find((i) => i.id === id)?.text ?? "")
        .join(" → ") ?? ""
    );
  return "";
}
