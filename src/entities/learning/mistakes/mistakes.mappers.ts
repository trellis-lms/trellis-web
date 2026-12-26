import type { components } from "@/shared/api/generated/openapi";
import { EXERCISE_KINDS } from "../videoPractice/videoPractice.constants";
import type { ExerciseKind } from "../videoPractice/videoPractice.types";
import {
  MISTAKE_ANSWER_KINDS as ANSWER,
  MISTAKE_QUESTION_KINDS as KIND,
  MISTAKE_SORTS,
  MISTAKE_SOURCES as SOURCE,
  MISTAKE_STATES as STATE,
} from "./mistakes.constants";
import type {
  Mistake,
  MistakeAnswer,
  MistakeListQuery,
  MistakeOrigin,
  MistakePage,
  MistakeQuestionKind,
  MistakeScope,
  MistakeSource,
  MistakeSummary,
} from "./mistakes.types";

type Schemas = components["schemas"];
export type WireMistake = Schemas["MistakeView"];
export type WireMistakeOrigin = Schemas["MistakeOriginView"];
export type WireMistakePage = Schemas["MistakePageView"];
export type WireMistakeSummary = Schemas["MistakeSummaryView"];
export type WireMistakeKind = WireMistake["kind"];
export type WireMistakeSource = WireMistake["source"];

export const WIRE_SOURCES: Record<MistakeSource, WireMistakeSource> = {
  [SOURCE.EXAM]: "EXAM",
  [SOURCE.VIDEO]: "VIDEO",
  [SOURCE.OWN_SET]: "OWN_SET",
};
const SOURCES: Record<WireMistakeSource, MistakeSource> = {
  EXAM: SOURCE.EXAM,
  VIDEO: SOURCE.VIDEO,
  OWN_SET: SOURCE.OWN_SET,
};

const QUESTION_KINDS: Partial<Record<WireMistakeKind, MistakeQuestionKind>> = {
  SINGLE: KIND.SINGLE,
  MULTIPLE: KIND.MULTIPLE,
  TRUE_FALSE: KIND.TRUE_FALSE,
  STATEMENTS: KIND.STATEMENTS,
  FILL_BLANK: KIND.FILL_BLANK,
  ESSAY: KIND.ESSAY,
};

const SENTENCE_KINDS: Partial<Record<WireMistakeKind, ExerciseKind>> = {
  VIDEO_FILL_BLANK: EXERCISE_KINDS.CLOZE,
  DICTATION: EXERCISE_KINDS.DICTATION,
  SHADOWING: EXERCISE_KINDS.SHADOWING,
  LISTEN_REPEAT: EXERCISE_KINDS.LISTEN_REPEAT,
};

export function toOrigin(wire: WireMistakeOrigin): MistakeOrigin {
  return {
    key: wire.key,
    source: SOURCES[wire.source],
    title: wire.title,
    note: wire.note,
    isFormerClass: wire.formerClass,
    at: wire.at,
    attemptId: wire.attemptId ?? null,
    setId: wire.setId ?? null,
  };
}

function toAnswer(wire: WireMistake["answer"]): MistakeAnswer | null {
  if (!wire) return null;
  if (wire.optionIds?.length) return { kind: ANSWER.OPTIONS, optionIds: wire.optionIds };
  return wire.text?.trim() ? { kind: ANSWER.TEXT, text: wire.text } : null;
}

/** Null for a kind this screen cannot ask, which the server does not list. */
export function toMistake(wire: WireMistake): Mistake | null {
  const base = {
    id: wire.id,
    state: wire.state === "FIXED" ? STATE.FIXED : STATE.OPEN,
    misses: wire.misses,
    lastMissedAt: wire.lastMissedAt,
    fixedAt: wire.fixedAt ?? null,
    origins: wire.origins.map(toOrigin),
    answer: toAnswer(wire.answer),
  };
  const source = SOURCES[wire.source];
  if (source === SOURCE.VIDEO) {
    const kind = SENTENCE_KINDS[wire.kind];
    const sentence = wire.sentence;
    if (!kind || !sentence) return null;
    return {
      ...base,
      source,
      kind,
      sentence: {
        ...sentence,
        translation: sentence.translation ?? "",
        transcriptId: sentence.transcriptId ?? null,
      },
    };
  }
  const kind = QUESTION_KINDS[wire.kind];
  if (!kind || !wire.question) return null;
  return {
    ...base,
    source,
    setId: wire.setId ?? null,
    questionId: wire.questionId ?? null,
    question: {
      kind,
      prompt: wire.question.prompt,
      options: wire.question.options.map(({ id, text, correct }) => ({ id, text, isCorrect: correct })),
      accepted: wire.question.accepted,
      explanation: wire.question.explanation ?? null,
    },
  };
}

export const toMistakes = (wire: readonly WireMistake[]) =>
  wire.map(toMistake).filter((entry) => entry !== null);

export function toPage(wire: WireMistakePage): MistakePage {
  return { ...wire, items: toMistakes(wire.items) };
}

export function toSummary(wire: WireMistakeSummary): MistakeSummary {
  const bySource: MistakeSummary["bySource"] = {
    exam: { open: 0, fixed: 0 },
    video: { open: 0, fixed: 0 },
    ownSet: { open: 0, fixed: 0 },
  };
  for (const { source, open, fixed } of wire.sources ?? [])
    if (source) bySource[SOURCES[source]] = { open: open ?? 0, fixed: fixed ?? 0 };
  return {
    bySource,
    kinds: (wire.kinds ?? []).flatMap(({ kind, misses }) => {
      const known = kind ? (QUESTION_KINDS[kind] ?? SENTENCE_KINDS[kind]) : undefined;
      return known ? [{ kind: known, misses: misses ?? 0 }] : [];
    }),
    recentlyFixed: toMistakes(wire.recentlyFixed),
    hiddenExams: wire.hiddenExams,
    resultOnly: wire.resultOnly,
  };
}

export const toScopeParams = ({ source, origin }: MistakeScope) => ({
  source: source ? WIRE_SOURCES[source] : undefined,
  origin: origin || undefined,
});

export function toListParams(query: MistakeListQuery) {
  return {
    ...toScopeParams(query),
    state: query.state ? (query.state === STATE.FIXED ? "FIXED" : "OPEN") : undefined,
    q: query.q || undefined,
    sort: query.sort === MISTAKE_SORTS.MOST_MISSED ? "MOST_MISSED" : "RECENT",
    page: query.page,
    size: query.size,
  };
}
