import { normalizeAnswer } from "@/shared/lib/normalizeAnswer";
import { answerKey } from "../answerText/answerKey";
import { ANSWER_LANGUAGES, baseLanguageOf } from "../answerText/answerText.constants";
import { wordsOf } from "../videoStudy/videoStudy.selectors";
import { TYPED_ANSWER_RESULTS, type TypedAnswerResult } from "./review.constants";
import type { ReviewCard } from "./review.types";

const KANJI = /\p{Script=Han}/u;
const KANA_ONLY = /^[\p{Script=Hiragana}\p{Script=Katakana}ｦ-ﾟー\s]+$/u;

/** The stored reading answers a Japanese card for a kanji word, when it is typed in kana. */
function isReading(typed: string, card: ReviewCard): boolean {
  if (baseLanguageOf(card.language) !== ANSWER_LANGUAGES.JA) return false;
  if (!KANJI.test(card.surface) || !KANA_ONLY.test(typed)) return false;
  // A looked-up word keeps its kana and its romaji; a saved sentence one text cut into pieces.
  const key = answerKey(typed, card.language);
  return [card.pronunciation.join(""), ...card.pronunciation].some(
    (reading) => reading.length > 0 && answerKey(reading, card.language) === key,
  );
}

const DIGIT = /\p{Nd}/u;

/**
 * Digits typed for a word card that is one number word: "năm" is also a year, so writing numbers as
 * digits, which suits a whole sentence, would accept "5" for it.
 */
function isDigitForWord(typed: string, form: string, language: string): boolean {
  return DIGIT.test(typed) && !DIGIT.test(form) && wordsOf(form, language).length === 1;
}

/** Judges what a learner typed for a card against its word and its base form. */
export function typedAnswerResult(typed: string, card: ReviewCard): TypedAnswerResult {
  const key = answerKey(typed, card.language);
  if (!key) return TYPED_ANSWER_RESULTS.WRONG;
  const forms = [card.surface, card.lemma].filter((form) => !isDigitForWord(typed, form, card.language));
  const keys = forms.map((form) => answerKey(form, card.language));
  if (keys.includes(key) || isReading(typed, card)) return TYPED_ANSWER_RESULTS.RIGHT;
  // Both the spelling and the key without marks: "schon" for "schön" differs from its key "schoen".
  const isNear =
    forms.some((form) => normalizeAnswer(form) === normalizeAnswer(typed)) ||
    keys.some((form) => normalizeAnswer(form) === normalizeAnswer(key));
  return isNear ? TYPED_ANSWER_RESULTS.NEAR : TYPED_ANSWER_RESULTS.WRONG;
}
