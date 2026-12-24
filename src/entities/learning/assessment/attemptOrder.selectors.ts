import type { SessionDelivery } from "@/entities/instructor/sessions/assessmentSession.types";
import { SESSION_GROUP_ORDER as GO } from "@/entities/instructor/sessions/assessmentSession.constants";
import { QUESTION_KINDS } from "../studio/studio.constants";
import type { QuestionKind } from "../studio/studio.constants";
import { ORDER_PRNG as P, ORDER_STREAMS as STREAM, UNGROUPED_KEY } from "./attemptOrder.constants";

/**
 * What the backend stores on an attempt: the order chosen once at start. `null` means "the paper's
 * own order", so an attempt of a round without shuffling carries nothing.
 */
export type AttemptOrder = {
  questionOrder?: string[] | null;
  optionOrder?: Record<string, string[]> | null;
};
export type OrderQuestion = {
  revisionId: string;
  kind: QuestionKind;
  groupId?: string | undefined;
  /** Sets of groups (`bySet`) are the skills of the paper; a group takes its first question's. */
  skill?: string | undefined;
  optionIds: string[];
};
export type ShuffleRules = Pick<SessionDelivery, "shuffleQuestions" | "shuffleOptions" | "groupOrder">;

const SHUFFLED_OPTION_KINDS: readonly QuestionKind[] = [
  QUESTION_KINDS.SINGLE_CHOICE,
  QUESTION_KINDS.MULTI_CHOICE,
];

function seedOf(text: string) {
  let hash: number = P.FNV_OFFSET;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), P.FNV_PRIME);
  return hash >>> 0;
}
function randomFrom(text: string) {
  let state = seedOf(text);
  return () => {
    state = (state + P.STEP) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> P.MIX_A), t | 1);
    t ^= t + Math.imul(t ^ (t >>> P.MIX_B), t | P.MIX_C);
    return ((t ^ (t >>> P.MIX_D)) >>> 0) / P.RANGE;
  };
}
function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1)),
      a = out[i],
      b = out[j];
    if (a !== undefined && b !== undefined) {
      out[i] = b;
      out[j] = a;
    }
  }
  return out;
}

/**
 * Items in the order one seed deals them: the step the server repeats (`SeededShuffle`), pinned
 * by the shared vectors, so an order stored by the server reads the same here.
 */
export const seededShuffle = <T>(seed: string, items: readonly T[]): T[] => shuffled(items, randomFrom(seed));

/** Groups in paper order; a question without a group joins the one implicit group. */
function groupsOf(questions: readonly OrderQuestion[]) {
  const groups = new Map<string, OrderQuestion[]>();
  for (const q of questions) {
    const key = q.groupId ?? UNGROUPED_KEY;
    groups.set(key, [...(groups.get(key) ?? []), q]);
  }
  return [...groups.entries()].map(([key, items]) => ({ key, items, set: items[0]?.skill ?? "" }));
}

/** Groups move whole: all of them, only among those of the same set, or not at all. */
function orderedGroups(
  groups: ReturnType<typeof groupsOf>,
  rule: ShuffleRules["groupOrder"],
  random: () => number,
) {
  if (rule === GO.ALL) return shuffled(groups, random);
  if (rule !== GO.BY_SET) return groups;
  // Each slot keeps its set; the groups of one set are dealt back among that set's slots.
  const bySet = new Map<string, typeof groups>();
  for (const g of groups) bySet.set(g.set, shuffled([...(bySet.get(g.set) ?? []), g], random));
  const taken = new Map<string, number>();
  return groups.map((slot) => {
    const at = taken.get(slot.set) ?? 0;
    taken.set(slot.set, at + 1);
    return bySet.get(slot.set)?.[at] ?? slot;
  });
}

/**
 * The order of one new attempt. Matching, ordering, fill-in and essay keep their options (their
 * parts are not lettered choices); answers are stored by option id, so grading never reads a letter.
 */
export function chooseAttemptOrder(
  attemptId: string,
  rules: ShuffleRules,
  questions: readonly OrderQuestion[],
): Required<AttemptOrder> {
  const questionOrder = rules.shuffleQuestions
    ? (() => {
        const groups = groupsOf(questions);
        // Questions of one group follow its passage (gap 1, 2, 3...), so they keep their order; only
        // questions outside any group are shuffled, and whole groups move by `groupOrder`.
        const inside = groups.map((g) =>
          g.key === UNGROUPED_KEY
            ? { ...g, items: shuffled(g.items, randomFrom(`${attemptId}:${STREAM.QUESTIONS}:${g.key}`)) }
            : g,
        );
        // A paper without groups is one implicit group: `groupOrder` has nothing to move.
        const hasGroups = groups.some((g) => g.key !== UNGROUPED_KEY);
        const placed = hasGroups
          ? orderedGroups(inside, rules.groupOrder, randomFrom(`${attemptId}:${STREAM.GROUPS}`))
          : inside;
        return placed.flatMap((g) => g.items.map((q) => q.revisionId));
      })()
    : null;
  const optionOrder = rules.shuffleOptions
    ? Object.fromEntries(
        questions
          .filter((q) => SHUFFLED_OPTION_KINDS.includes(q.kind) && q.optionIds.length > 1)
          .map((q) => [
            q.revisionId,
            shuffled(q.optionIds, randomFrom(`${attemptId}:${STREAM.OPTIONS}:${q.revisionId}`)),
          ]),
      )
    : null;
  return { questionOrder, optionOrder };
}

/**
 * Items in the order the student saw. A stored order that no longer covers the paper exactly is
 * ignored rather than trusted, so a bad record shows the paper's order instead of losing questions.
 */
export function inAttemptOrder<T>(
  order: readonly string[] | null | undefined,
  items: readonly T[],
  idOf: (item: T) => string,
): T[] {
  if (!order || order.length !== items.length) return [...items];
  const byId = new Map(items.map((item) => [idOf(item), item]));
  const placed = order.flatMap((id) => {
    const item = byId.get(id);
    return item === undefined ? [] : [item];
  });
  return placed.length === items.length ? placed : [...items];
}
export function questionsInOrder<T extends { revisionId: string }>(
  attempt: AttemptOrder,
  items: readonly T[],
) {
  return inAttemptOrder(attempt.questionOrder, items, (item) => item.revisionId);
}
export function optionsInOrder<T extends { id: string }>(
  attempt: AttemptOrder,
  revisionId: string,
  options: readonly T[],
) {
  return inAttemptOrder(attempt.optionOrder?.[revisionId], options, (option) => option.id);
}
/** True when the student's paper differs from the printed one. */
export const isShuffled = (attempt: AttemptOrder) =>
  Boolean(attempt.questionOrder?.length) ||
  Boolean(attempt.optionOrder && Object.keys(attempt.optionOrder).length);
