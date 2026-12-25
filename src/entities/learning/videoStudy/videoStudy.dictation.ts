import { ALIGNMENT_STEPS, alignAnswer, isAccentSlip, type AnswerUnit } from "../answerText/answerAlignment";
import { CHARACTER_LANGUAGES, baseLanguageOf } from "../answerText/answerText.constants";
import { DICTATION_TOKEN_STATES, type DictationTokenState } from "./videoStudy.constants";
import { wordsOf } from "./videoStudy.selectors";
import type { DictationResult, DictationToken, ReadingPiece } from "./videoStudy.types";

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

function startsOf(sentence: string, words: readonly string[]): number[] {
  let from = 0;
  return words.map((word) => {
    const start = sentence.indexOf(word, from);
    from = start + word.length;
    return start;
  });
}

/**
 * Each word with the punctuation written around it, for showing the sentence back as it was written.
 * What follows a word up to the last space belongs to it; the rest opens the next one.
 */
function asWritten(sentence: string, words: readonly string[]): string[] {
  const starts = startsOf(sentence, words);
  let lead = sentence.slice(0, starts[0]).trim();
  return words.map((word, i) => {
    const gap = sentence.slice((starts[i] ?? 0) + word.length, starts[i + 1] ?? sentence.length);
    const space = i + 1 < words.length ? gap.search(/\s\S*$/u) : -1;
    const shown = `${lead}${word}${(space < 0 ? gap : gap.slice(0, space)).trim()}`;
    lead = space < 0 ? "" : gap.slice(space + 1);
    return shown;
  });
}

/**
 * For each word, the units written in it. A unit can cover several words ("hai mươi mốt" is one
 * number); one outside every word (a symbol) goes with the word before it, so it still counts.
 */
function unitsByWord(sentence: string, words: readonly string[], units: readonly AnswerUnit[]): number[][] {
  const starts = startsOf(sentence, words);
  const owned = words.map((): number[] => []);
  units.forEach((unit, index) => {
    let isInWord = false;
    let before = 0;
    starts.forEach((start, word) => {
      if (start <= unit.from) before = word;
      if (start < unit.to && unit.from < start + (words[word]?.length ?? 0)) {
        owned[word]?.push(index);
        isInWord = true;
      }
    });
    if (!isInWord) owned[before]?.push(index);
  });
  return owned;
}

type Extra = { at: number; text: string };

/**
 * Compares what the learner typed with the original sentence. Both are turned into answer keys, so a
 * spelling that sounds the same counts, and case and punctuation do not. A longest-common-subsequence
 * pass over the words (characters in Chinese, Japanese and Korean) decides what matches, so one missing
 * word does not mark every later word wrong. Each word is shown as the sentence wrote it.
 */
export function compareDictation(
  typed: string,
  original: string,
  language: string,
  pieces?: readonly ReadingPiece[],
): DictationResult {
  const sentence = original.normalize("NFC");
  const answer = typed.normalize("NFC");
  const expectedWords = dictationWords(sentence, language);
  const givenWords = dictationWords(answer, language);
  const written = asWritten(sentence, expectedWords);
  const normalized = pieces?.map((piece) => ({ ...piece, text: piece.text.normalize("NFC") }));
  const { expected, given, steps } = alignAnswer(answer, sentence, language, normalized);

  // What happened to each expected unit, and where in the sentence each unused typed unit fell.
  const matches: (DictationTokenState | undefined)[] = new Array(expected.length).fill(undefined);
  const unused = new Map<number, number>();
  let i = 0;
  let j = 0;
  for (const step of steps) {
    if (step.kind === ALIGNMENT_STEPS.SAME) matches[i] = DICTATION_TOKEN_STATES.CORRECT;
    else if (step.kind === ALIGNMENT_STEPS.SPOKEN) {
      matches.fill(DICTATION_TOKEN_STATES.CORRECT, i, i + step.expected);
    } else if (step.kind === ALIGNMENT_STEPS.READING) {
      matches.fill(DICTATION_TOKEN_STATES.UNCHECKED, i, i + step.expected);
    } else if (step.given) unused.set(j, i);
    i += step.expected;
    j += step.given;
  }

  const extras: Extra[] = unitsByWord(answer, givenWords, given).flatMap((units, word) => {
    const first = units.find((unit) => unused.has(unit));
    return first === undefined ? [] : [{ at: unused.get(first) ?? 0, text: givenWords[word] ?? "" }];
  });

  const tokens: DictationToken[] = [];
  const addExtra = () => {
    const extra = extras.shift();
    if (extra) tokens.push({ text: extra.text, state: DICTATION_TOKEN_STATES.EXTRA });
  };
  const owned = unitsByWord(sentence, expectedWords, expected);
  const states = owned.map((units, word) => {
    const first = units[0] ?? 0;
    const end = (units.at(-1) ?? 0) + 1;
    const found = units.map((unit) => matches[unit]);
    const isWhole = units.length > 0 && found.every((state) => state !== undefined);
    while (extras[0] && (isWhole ? extras[0].at <= first : extras[0].at < first)) addExtra();
    const isReplaced = !isWhole && extras[0] !== undefined && extras[0].at <= end;
    let state: DictationTokenState = DICTATION_TOKEN_STATES.MISSING;
    if (isWhole) {
      state = found.includes(DICTATION_TOKEN_STATES.UNCHECKED)
        ? DICTATION_TOKEN_STATES.UNCHECKED
        : DICTATION_TOKEN_STATES.CORRECT;
    } else if (isReplaced || found.some((match) => match !== undefined)) {
      const isSlip = isReplaced && isAccentSlip(extras[0]?.text ?? "", expectedWords[word] ?? "", language);
      state = isSlip ? DICTATION_TOKEN_STATES.ACCENT : DICTATION_TOKEN_STATES.WRONG;
    }
    tokens.push({ text: written[word] ?? "", state });
    if (isReplaced) addExtra();
    return state;
  });
  while (extras.length) addExtra();

  const isByCharacter = CHARACTER_LANGUAGES.includes(baseLanguageOf(language));
  const right = isByCharacter
    ? matches.filter((match) => match !== undefined).length
    : states.filter(
        (state) => state === DICTATION_TOKEN_STATES.CORRECT || state === DICTATION_TOKEN_STATES.UNCHECKED,
      ).length;
  const total = isByCharacter ? expected.length : states.length;
  return { tokens, accuracy: total === 0 ? 0 : Math.round((right / total) * 100) };
}
