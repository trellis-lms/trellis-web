import { DICTATION_TOKEN_STATES } from "./videoStudy.constants";
import { foldApostrophes, wordsOf } from "./videoStudy.selectors";
import type { DictationResult, DictationToken } from "./videoStudy.types";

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
  const expected = wordsOf(original, language);
  const given = wordsOf(typed, language);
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
      tokens.push({ text: expected[i] ?? "", state: DICTATION_TOKEN_STATES.CORRECT });
      i += 1;
      j += 1;
      continue;
    }
    const skipExpected = lengths[i + 1]?.[j] ?? 0;
    const skipGiven = lengths[i]?.[j + 1] ?? 0;
    const bothLeft = i < a.length && j < b.length;
    if (bothLeft && skipExpected === skipGiven) {
      // Same slot, different word: the learner typed something else here.
      tokens.push({ text: expected[i] ?? "", state: DICTATION_TOKEN_STATES.WRONG });
      tokens.push({ text: given[j] ?? "", state: DICTATION_TOKEN_STATES.EXTRA });
      i += 1;
      j += 1;
    } else if (i < a.length && (j >= b.length || skipExpected >= skipGiven)) {
      tokens.push({ text: expected[i] ?? "", state: DICTATION_TOKEN_STATES.MISSING });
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
