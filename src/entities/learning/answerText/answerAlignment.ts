import { matchingPieces } from "../videoStudy/videoStudy.pronunciation";
import type { ReadingPiece } from "../videoStudy/videoStudy.types";
import { joinPercent, traceAnswer } from "./answerKey";
import {
  ANSWER_LANGUAGES,
  CHARACTER_LANGUAGES,
  KANA_PER_KANJI,
  MAX_KANJI_RUN,
  baseLanguageOf,
} from "./answerText.constants";
import { digitValuesIn, hasNumberWords, writeNumbersAsDigits } from "./numberWords";
import type { TracedText } from "./tracedText";

/**
 * A comparable piece of a key (a word, or a character) and the source range it was written in. `said`
 * is the piece as typed when a number in words was turned into digits for this comparison.
 */
export type AnswerUnit = { text: string; from: number; to: number; said?: string };

function unitsOf(traced: TracedText, language: string): AnswerUnit[] {
  const pattern = CHARACTER_LANGUAGES.includes(baseLanguageOf(language)) ? /[^ ]/gu : /[^ ]+/gu;
  return Array.from(traced.value.matchAll(pattern), (found) => ({
    text: found[0],
    from: traced.from[found.index] ?? 0,
    to: traced.to[found.index + found[0].length - 1] ?? 0,
  }));
}

export function answerUnits(text: string, language: string): AnswerUnit[] {
  return unitsOf(traceAnswer(text, language), language);
}

/** The units of a text whose number words are written in digits where the other text has those digits. */
function unitsBeside(traced: TracedText, other: TracedText, language: string): AnswerUnit[] {
  const base = baseLanguageOf(language);
  if (!hasNumberWords(base)) return unitsOf(traced, language);
  const spelt = (word: string) => traceAnswer(word, base).value;
  const numbers = writeNumbersAsDigits(traced, base, digitValuesIn(other.value), spelt);
  return unitsOf(joinPercent(numbers.traced), language).map((unit) => {
    const number = numbers.written.get(unit.from);
    return number ? { ...unit, said: unit.text.replace(number.digits, number.words) } : unit;
  });
}

/** Two rewritten numbers are compared as typed: "dois" and "duas" are both 2 and sound different. */
function isSameUnit(a: AnswerUnit, b: AnswerUnit): boolean {
  if (a.said && b.said) return a.said === b.said;
  return a.text === b.text || a.said === b.text || b.said === a.text;
}

export const ALIGNMENT_STEPS = {
  SAME: "same",
  /** Kana typed where the original has kanji, and it is how the line's pieces read them. */
  SPOKEN: "spoken",
  /** Kana typed where the original has kanji: plausible, but no sure reading to check it against. */
  READING: "reading",
  REPLACED: "replaced",
  MISSING: "missing",
  EXTRA: "extra",
} as const;

const MATCHING_STEPS: ReadonlySet<string> = new Set([
  ALIGNMENT_STEPS.SAME,
  ALIGNMENT_STEPS.SPOKEN,
  ALIGNMENT_STEPS.READING,
]);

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

/** A stretch of kanji units, from one position, that the line's pieces surely read. */
type Spoken = { expected: number; kana: readonly string[] };

/**
 * For each unit, the stretches starting there that begin and end on piece edges and hold only sure
 * readings (`sure`), as the kana units a learner would type. `checked` holds their lengths, so that no
 * guess by length replaces a reading that is known.
 */
function spokenRuns(
  units: readonly AnswerUnit[],
  runs: readonly (readonly number[])[],
  pieces: readonly ReadingPiece[],
  language: string,
): { sure: Spoken[][]; checked: Set<number>[] } {
  const startingAt = new Map<number, number>();
  const ends = new Set<number>();
  let at = 0;
  pieces.forEach((piece, index) => {
    startingAt.set(at, index);
    at += piece.text.length;
    ends.add(at);
  });
  const sure = units.map((): Spoken[] => []);
  const checked = units.map(() => new Set<number>());
  units.forEach((first, start) => {
    // Two units written as one stretch ("十" read as the digits 1 and 0) cannot be told apart.
    const firstPiece = startingAt.get(first.from);
    if (firstPiece === undefined || (units[start - 1]?.to ?? 0) > first.from) return;
    for (let length = 1; length <= (runs[start]?.length ?? 0); length += 1) {
      const end = units[start + length - 1]?.to ?? 0;
      if (!ends.has(end) || (units[start + length]?.from ?? end) < end) continue;
      let kana = "";
      let isSure = true;
      for (let index = firstPiece, from = first.from; from < end; index += 1) {
        const piece = pieces[index];
        if (!piece) break;
        from += piece.text.length;
        if (!piece.readings?.kana || piece.isUncertain) isSure = false;
        kana += piece.readings?.kana ?? "";
      }
      if (!isSure) continue;
      sure[start]?.push({ expected: length, kana: answerUnits(kana, language).map((unit) => unit.text) });
      checked[start]?.add(length);
    }
  });
  return { sure, checked };
}

/**
 * Longest common subsequence of the two unit lists. In Japanese a run of kanji may also be answered in
 * kana. Where the pieces surely read the run, exactly that kana matches it. Elsewhere a run of kana of a
 * plausible length may stand for it, when it takes the whole gap between two matches (or the text's
 * edge); a gap holding any other kanji is never a reading.
 */
export function alignAnswer(
  typed: string,
  original: string,
  language: string,
  pieces?: readonly ReadingPiece[],
): { expected: AnswerUnit[]; given: AnswerUnit[]; steps: AlignmentStep[] } {
  const originalTraced = traceAnswer(original, language);
  const typedTraced = traceAnswer(typed, language);
  const expected = unitsBeside(originalTraced, typedTraced, language);
  const given = unitsBeside(typedTraced, originalTraced, language);
  const n = expected.length;
  const m = given.length;
  const isJapanese = baseLanguageOf(language) === ANSWER_LANGUAGES.JA;
  const runs = isJapanese ? kanjiRuns(expected, original) : [];
  const matching = isJapanese ? matchingPieces(original, pieces) : undefined;
  const known = matching ? spokenRuns(expected, runs, matching, language) : undefined;
  const isKana = given.map((unit) => HIRAGANA_ONLY.test(typed.slice(unit.from, unit.to)));
  const isSame = (i: number, j: number) => {
    const a = expected[i];
    const b = given[j];
    return a !== undefined && b !== undefined && isSameUnit(a, b);
  };

  // `open` is the best score from (i, j); `anchored` is the same right after a match or at the start,
  // the only places a reading that is only guessed may begin. A known one is a match like any other.
  const table = () => Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const open = table();
  const anchored = table();
  const readings = new Map<number, Reading>();
  const spoken = new Map<number, Reading>();
  const at = (scores: number[][], i: number, j: number) => scores[i]?.[j] ?? 0;

  function bestSpoken(i: number, j: number): Reading | undefined {
    let best: Reading | undefined;
    for (const { expected: length, kana } of known?.sure[i] ?? []) {
      if (!kana.every((unit, k) => isKana[j + k] && given[j + k]?.text === unit)) continue;
      const score = length * SCORE.READING + at(anchored, i + length, j + kana.length);
      if (!best || score > best.score) best = { expected: length, given: kana.length, score };
    }
    return best;
  }

  function bestReading(i: number, j: number): Reading | undefined {
    let best: Reading | undefined;
    const counts = runs[i] ?? [];
    for (let length = 1; length <= counts.length; length += 1) {
      if (known?.checked[i]?.has(length)) continue;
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
      const sure = i < n && j < m ? bestSpoken(i, j) : undefined;
      if (sure) {
        spoken.set(i * (m + 1) + j, sure);
        score = Math.max(score, sure.score);
      }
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
    isAnchored = kind === ALIGNMENT_STEPS.SAME || kind === ALIGNMENT_STEPS.SPOKEN;
  };
  while (i < n || j < m) {
    const best = at(isAnchored ? anchored : open, i, j);
    const sure = spoken.get(i * (m + 1) + j);
    const reading = isAnchored ? readings.get(i * (m + 1) + j) : undefined;
    if (isSame(i, j) && best === SCORE.SAME + at(anchored, i + 1, j + 1)) {
      take(ALIGNMENT_STEPS.SAME, 1, 1);
      continue;
    }
    if (sure && best === sure.score) {
      take(ALIGNMENT_STEPS.SPOKEN, sure.expected, sure.given);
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
export function isSameAnswer(
  typed: string,
  original: string,
  language: string,
  pieces?: readonly ReadingPiece[],
): boolean {
  const { expected, steps } = alignAnswer(typed, original, language, pieces);
  return expected.length > 0 && steps.every((step) => MATCHING_STEPS.has(step.kind));
}

/*
 * The marks that, in each language, belong to the spelling of a word, the cedilla of French and
 * Portuguese included. The Spanish tilde makes another letter, so it is not here. Languages left out use
 * marks for another word or sound.
 */
const ACCENT_MARKS: Partial<Record<string, RegExp>> = {
  [ANSWER_LANGUAGES.DE]: /\u0308/g,
  [ANSWER_LANGUAGES.ES]: /[\u0301\u0308]/g,
  [ANSWER_LANGUAGES.FR]: /[\u0300\u0301\u0302\u0308\u0327]/g,
  [ANSWER_LANGUAGES.IT]: /[\u0300\u0301]/g,
  [ANSWER_LANGUAGES.PT]: /[\u0300\u0301\u0302\u0303\u0308\u0327]/g,
  [ANSWER_LANGUAGES.RU]: /(?<=[еи])[\u0306\u0308]/gi,
};

/** Whether the two are different answers only because of accents. */
export function isAccentSlip(typed: string, original: string, language: string): boolean {
  const marks = ACCENT_MARKS[baseLanguageOf(language)];
  if (!marks || isSameAnswer(typed, original, language)) return false;
  const bare = (text: string) => text.normalize("NFD").replace(marks, "").normalize("NFC");
  return isSameAnswer(bare(typed), bare(original), language);
}
