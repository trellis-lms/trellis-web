import { traceAnswer } from "./answerKey";
import {
  ANSWER_LANGUAGES,
  CHARACTER_LANGUAGES,
  KANA_PER_KANJI,
  MAX_KANJI_RUN,
  baseLanguageOf,
} from "./answerText.constants";

/** A comparable piece of a key (a word, or a character) and the source range it was written in. */
export type AnswerUnit = { text: string; from: number; to: number };

export function answerUnits(text: string, language: string): AnswerUnit[] {
  const traced = traceAnswer(text, language);
  const pattern = CHARACTER_LANGUAGES.includes(baseLanguageOf(language)) ? /[^ ]/gu : /[^ ]+/gu;
  return Array.from(traced.value.matchAll(pattern), (found) => ({
    text: found[0],
    from: traced.from[found.index] ?? 0,
    to: traced.to[found.index + found[0].length - 1] ?? 0,
  }));
}

export const ALIGNMENT_STEPS = {
  SAME: "same",
  /** Kana typed where the original has kanji: plausible, but there is no dictionary to check it. */
  READING: "reading",
  REPLACED: "replaced",
  MISSING: "missing",
  EXTRA: "extra",
} as const;

/** `expected` and `given` units consumed from the positions reached so far. */
export type AlignmentStep = {
  kind: (typeof ALIGNMENT_STEPS)[keyof typeof ALIGNMENT_STEPS];
  expected: number;
  given: number;
};

const HAN = /\p{Script=Han}/gu;
/** As typed: katakana in place of kanji is not taken for a reading. */
const HIRAGANA_ONLY = /^[\p{Script=Hiragana}ー]+$/u;

/** A unit matched outright outweighs one explained by a reading, so typed kanji always win. */
const SCORE = { SAME: 1001, READING: 1000 } as const;
type Reading = { expected: number; given: number; score: number };

/** For each position, how many kanji end a run of units written in kanji that starts there. */
function kanjiRuns(units: readonly AnswerUnit[], source: string): number[][] {
  return units.map((first, start) => {
    const counts: number[] = [];
    for (let end = start; end < units.length && end - start < MAX_KANJI_RUN; end += 1) {
      const unit = units[end];
      if (!unit || !source.slice(unit.from, unit.to).match(HAN)) break;
      counts.push(source.slice(first.from, unit.to).match(HAN)?.length ?? 0);
    }
    return counts;
  });
}

/**
 * Longest common subsequence of the two unit lists. In Japanese a run of kanji may also be answered by
 * a run of kana of a plausible length that takes the whole gap between two matches (or the text's
 * edge); a gap holding any other kanji is never a reading.
 */
export function alignAnswer(
  typed: string,
  original: string,
  language: string,
): { expected: AnswerUnit[]; given: AnswerUnit[]; steps: AlignmentStep[] } {
  const expected = answerUnits(original, language);
  const given = answerUnits(typed, language);
  const n = expected.length;
  const m = given.length;
  const isJapanese = baseLanguageOf(language) === ANSWER_LANGUAGES.JA;
  const runs = isJapanese ? kanjiRuns(expected, original) : [];
  const isKana = given.map((unit) => HIRAGANA_ONLY.test(typed.slice(unit.from, unit.to)));
  const isSame = (i: number, j: number) => i < n && j < m && expected[i]?.text === given[j]?.text;

  // `open` is the best score from (i, j); `anchored` is the same right after a match or at the start,
  // the only places a reading may begin.
  const table = () => Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const open = table();
  const anchored = table();
  const readings = new Map<number, Reading>();
  const at = (scores: number[][], i: number, j: number) => scores[i]?.[j] ?? 0;

  function bestReading(i: number, j: number): Reading | undefined {
    let best: Reading | undefined;
    const counts = runs[i] ?? [];
    for (let length = 1; length <= counts.length; length += 1) {
      const kanji = counts[length - 1] ?? 0;
      for (let size = 1; size <= kanji * KANA_PER_KANJI.MAX && j + size <= m; size += 1) {
        if (!isKana[j + size - 1]) break;
        if (size < kanji * KANA_PER_KANJI.MIN) continue;
        const nextExpected = i + length;
        const nextGiven = j + size;
        const isEnd = nextExpected === n && nextGiven === m;
        if (!isEnd && !isSame(nextExpected, nextGiven)) continue;
        const rest = isEnd ? 0 : SCORE.SAME + at(anchored, nextExpected + 1, nextGiven + 1);
        const score = length * SCORE.READING + rest;
        if (!best || score > best.score) best = { expected: length, given: size, score };
      }
    }
    return best;
  }

  for (let i = n; i >= 0; i -= 1) {
    for (let j = m; j >= 0; j -= 1) {
      const row = open[i];
      const anchoredRow = anchored[i];
      if (!row || !anchoredRow) continue;
      let score = isSame(i, j) ? SCORE.SAME + at(anchored, i + 1, j + 1) : 0;
      if (i < n) score = Math.max(score, at(open, i + 1, j));
      if (j < m) score = Math.max(score, at(open, i, j + 1));
      row[j] = score;
      const reading = isJapanese && i < n && j < m ? bestReading(i, j) : undefined;
      if (reading) readings.set(i * (m + 1) + j, reading);
      anchoredRow[j] = Math.max(score, reading?.score ?? 0);
    }
  }

  const steps: AlignmentStep[] = [];
  let i = 0;
  let j = 0;
  let isAnchored = true;
  const take = (kind: AlignmentStep["kind"], expectedCount: number, givenCount: number) => {
    steps.push({ kind, expected: expectedCount, given: givenCount });
    i += expectedCount;
    j += givenCount;
    isAnchored = kind === ALIGNMENT_STEPS.SAME;
  };
  while (i < n || j < m) {
    const best = at(isAnchored ? anchored : open, i, j);
    const reading = isAnchored ? readings.get(i * (m + 1) + j) : undefined;
    if (isSame(i, j) && best === SCORE.SAME + at(anchored, i + 1, j + 1)) {
      take(ALIGNMENT_STEPS.SAME, 1, 1);
      continue;
    }
    if (reading && best === reading.score) {
      take(ALIGNMENT_STEPS.READING, reading.expected, reading.given);
      continue;
    }
    const skipExpected = at(open, i + 1, j);
    const skipGiven = at(open, i, j + 1);
    // Pairing the two off is only right when it gives up no later match: "a b" typed "b a" still has one.
    const isNothingLost = skipExpected === skipGiven && at(open, i + 1, j + 1) === skipExpected;
    if (i < n && j < m && isNothingLost) take(ALIGNMENT_STEPS.REPLACED, 1, 1);
    else if (i < n && (j >= m || skipExpected >= skipGiven)) take(ALIGNMENT_STEPS.MISSING, 1, 0);
    else take(ALIGNMENT_STEPS.EXTRA, 0, 1);
  }
  return { expected, given, steps };
}

/** Whether a short answer says the whole of the original and nothing else. */
export function isSameAnswer(typed: string, original: string, language: string): boolean {
  const { expected, steps } = alignAnswer(typed, original, language);
  return (
    expected.length > 0 &&
    steps.every((step) => step.kind === ALIGNMENT_STEPS.SAME || step.kind === ALIGNMENT_STEPS.READING)
  );
}
