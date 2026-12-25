import { NUMBER_WORDS, type NumberWords } from "./numberWords.data";
import { rewrite, type TracedText } from "./tracedText";

const WORDS_BY_LANGUAGE: Partial<Record<string, NumberWords>> = NUMBER_WORDS;
const LARGEST_NUMBER = 100;
/** A whole number on its own: neither half of "1.5" or "7:30" counts. */
const DIGITS = /(?<!\p{N}|\p{N}[.,:])\p{N}+(?!\p{N}|[.,:]\p{N})/gu;

type Matcher = { pattern: RegExp; values: ReadonlyMap<string, number> };
const matchers = new Map<string, Matcher>();

export const hasNumberWords = (language: string): boolean => language in NUMBER_WORDS;

/** The values from 0 to 100 that a text writes in digits. */
export function digitValuesIn(value: string): ReadonlySet<number> {
  const found = Array.from(value.matchAll(DIGITS), ([digits]) => Number(digits));
  return new Set(found.filter((number) => number <= LARGEST_NUMBER));
}

/** `spelt` puts a word of the table the way the text being searched has already been rewritten. */
function matcherOf(words: NumberWords, spelt: (word: string) => string): Matcher {
  const values = new Map(words.map(([word, value]) => [spelt(word), value]));
  const longestFirst = [...values.keys()].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{M}\\p{N}'])(?:${longestFirst.join("|")})(?![\\p{L}\\p{M}\\p{N}'])`,
    "gu",
  );
  return { pattern, values };
}

/**
 * Writes in digits each number word whose value is in `wanted`. `written` holds what was replaced,
 * by the place in the source where it starts.
 */
export function writeNumbersAsDigits(
  text: TracedText,
  language: string,
  wanted: ReadonlySet<number>,
  spelt: (word: string) => string,
): { traced: TracedText; written: ReadonlyMap<number, { digits: string; words: string }> } {
  const written = new Map<number, { digits: string; words: string }>();
  const words = WORDS_BY_LANGUAGE[language];
  if (!words || !wanted.size) return { traced: text, written };
  let matcher = matchers.get(language);
  if (!matcher) {
    matcher = matcherOf(words, spelt);
    matchers.set(language, matcher);
  }
  const { pattern, values } = matcher;
  const traced = rewrite(text, pattern, (match, offset) => {
    const value = values.get(match);
    if (value === undefined || !wanted.has(value)) return match;
    const digits = String(value);
    written.set(text.from[offset] ?? 0, { digits, words: match });
    return digits;
  });
  return { traced, written };
}
