import { DICTATION_TOKEN_STATES } from "./videoStudy.constants";
import { foldApostrophes, wordsOf } from "./videoStudy.selectors";
import type { DictationResult, DictationToken } from "./videoStudy.types";

/**
 * Anything that is not a letter, a mark, a digit or an apostrophe ends a dictation word. The word
 * segmenter alone keeps "Mr.Snail" as one word, which no learner types that way.
 */
const WORD_SEPARATORS = /[^\p{L}\p{M}\p{N}'\u2019]+/gu;
const WORD_SEPARATOR = " ";

/** The words both sides are compared by, so the sentence and the answer split the same way. */
function dictationWords(text: string, language: string): string[] {
  return wordsOf(text.normalize("NFC").replace(WORD_SEPARATORS, WORD_SEPARATOR), language);
}

/**
 * Each word with the punctuation written around it, for showing the sentence back as it was written.
 * What follows a word up to the last space belongs to it; the rest opens the next one.
 */
function asWritten(sentence: string, words: readonly string[]): string[] {
  const starts: number[] = [];
  let from = 0;
  for (const word of words) {
    const start = sentence.indexOf(word, from);
    starts.push(start);
    from = start + word.length;
  }
  let lead = sentence.slice(0, starts[0]).trim();
  return words.map((word, i) => {
    const gap = sentence.slice((starts[i] ?? 0) + word.length, starts[i + 1] ?? sentence.length);
    const space = i + 1 < words.length ? gap.search(/\s\S*$/u) : -1;
    const shown = `${lead}${word}${(space < 0 ? gap : gap.slice(0, space)).trim()}`;
    lead = space < 0 ? "" : gap.slice(space + 1);
    return shown;
  });
}

/** NFC and lower case, so a composed and a decomposed accent, a capital, or either apostrophe, is the same word. */
function normalize(word: string): string {
  return foldApostrophes(word.normalize("NFC")).toLocaleLowerCase();
}

/**
 * Compares what the learner typed with the original sentence word by word. Case and punctuation do
 * not count. A longest-common-subsequence pass decides which typed words match, so one missing word
 * does not mark every later word wrong.
 */
export function compareDictation(typed: string, original: string, language: string): DictationResult {
  const expected = dictationWords(original, language);
  const given = dictationWords(typed, language);
  const written = asWritten(original.normalize("NFC"), expected);
  const a = expected.map(normalize);
  const b = given.map(normalize);

  const lengths: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      const row = lengths[i];
      const below = lengths[i + 1];
      if (!row || !below) continue;
      row[j] = a[i] === b[j] ? (below[j + 1] ?? 0) + 1 : Math.max(below[j] ?? 0, row[j + 1] ?? 0);
    }
  }

  const tokens: DictationToken[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      tokens.push({ text: written[i] ?? "", state: DICTATION_TOKEN_STATES.CORRECT });
      i += 1;
      j += 1;
      continue;
    }
    const skipExpected = lengths[i + 1]?.[j] ?? 0;
    const skipGiven = lengths[i]?.[j + 1] ?? 0;
    const bothLeft = i < a.length && j < b.length;
    if (bothLeft && skipExpected === skipGiven) {
      // Same slot, different word: the learner typed something else here.
      tokens.push({ text: written[i] ?? "", state: DICTATION_TOKEN_STATES.WRONG });
      tokens.push({ text: given[j] ?? "", state: DICTATION_TOKEN_STATES.EXTRA });
      i += 1;
      j += 1;
    } else if (i < a.length && (j >= b.length || skipExpected >= skipGiven)) {
      tokens.push({ text: written[i] ?? "", state: DICTATION_TOKEN_STATES.MISSING });
      i += 1;
    } else {
      tokens.push({ text: given[j] ?? "", state: DICTATION_TOKEN_STATES.EXTRA });
      j += 1;
    }
  }

  const correct = tokens.filter((token) => token.state === DICTATION_TOKEN_STATES.CORRECT).length;
  const accuracy = expected.length === 0 ? 0 : Math.round((correct / expected.length) * 100);
  return { tokens, accuracy };
}
