import { QUESTION_STATES } from "./selfStudy.constants";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import type { SelfStudyProgress, SelfStudyRun, SelfStudySet, SelfStudySetListItem } from "./selfStudy.types";

type SelfStudyStore = { selfStudySets: SelfStudySet[]; selfStudyRuns: SelfStudyRun[] };

const latest = (a: string | null, b: string) => (a && a > b ? a : b);

/** A student's own sets, the one practised or changed most recently first. */
export function selfStudyList(store: SelfStudyStore, learnerId: string): SelfStudySetListItem[] {
  return store.selfStudySets
    .filter((set) => set.learnerId === learnerId)
    .map((set) => {
      const runs = store.selfStudyRuns.filter((run) => run.setId === set.id && run.learnerId === learnerId);
      const scores = runs.flatMap((run) => (run.score === null ? [] : [run.score]));
      return {
        set,
        questions: parseExamText(set.text).questions.length,
        lastPractisedAt: runs.reduce<string | null>((best, run) => latest(best, run.at), null),
        bestScore: scores.length ? Math.max(...scores) : null,
      };
    })
    .toSorted((a, b) =>
      latest(b.lastPractisedAt, b.set.updatedAt).localeCompare(latest(a.lastPractisedAt, a.set.updatedAt)),
    );
}

export function findSelfStudySet(
  store: SelfStudyStore,
  learnerId: string,
  setId: string,
): SelfStudySet | undefined {
  return store.selfStudySets.find((set) => set.id === setId && set.learnerId === learnerId);
}

/** A student's own progress on one set, read from every practice of it, oldest first. */
export function selfStudyProgress(
  store: SelfStudyStore,
  learnerId: string,
  setId: string,
  asked: readonly { id: string; prompt: string }[],
): SelfStudyProgress {
  // Runs are stored newest first; reversed, the stable sort keeps runs of one instant in the order
  // they happened (the sample's class clock stands still).
  const runs = store.selfStudyRuns
    .filter((run) => run.setId === setId && run.learnerId === learnerId)
    .toReversed()
    .toSorted((a, b) => a.at.localeCompare(b.at));
  const races = runs.flatMap((run) => (run.score === null ? [] : [run.score]));
  const latest = new Map<string, boolean>();
  const misses = new Map<string, number>();
  for (const outcome of runs.flatMap((run) => run.outcomes)) {
    latest.set(outcome.questionId, outcome.isKnown);
    if (!outcome.isKnown) misses.set(outcome.questionId, (misses.get(outcome.questionId) ?? 0) + 1);
  }
  const last = races.at(-1);
  const before = races.at(-2);
  return {
    best: races.length ? Math.max(...races) : null,
    lastChange: last !== undefined && before !== undefined ? last - before : null,
    mastered: asked.filter(({ id }) => latest.get(id) === true).length,
    questions: asked.map(({ id, prompt }) => {
      const known = latest.get(id);
      return {
        id,
        prompt,
        state:
          known === undefined ? QUESTION_STATES.NEW : known ? QUESTION_STATES.KNOWN : QUESTION_STATES.MISSED,
      };
    }),
    total: asked.length,
    weak: asked
      .filter(({ id }) => latest.get(id) === false)
      .map(({ id, prompt }) => ({ id, prompt, misses: misses.get(id) ?? 0 }))
      .toSorted((a, b) => b.misses - a.misses),
  };
}
