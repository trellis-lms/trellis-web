import { ANSWER_LANGUAGES, baseLanguageOf } from "./answerText.constants";
import { chineseRules, japaneseRules } from "./rules.han";
import { koreanRules } from "./rules.ko";
import { englishRules, frenchRules, germanRules, russianRules } from "./rules.latin";
import { italianRules, italianTypedAccents, portugueseRules, spanishRules } from "./rules.romance";
import { vietnameseRules } from "./rules.vi";
import { rewrite, traceText, type TracedText } from "./tracedText";

const LANGUAGE_RULES: Record<string, (text: TracedText) => TracedText> = {
  [ANSWER_LANGUAGES.DE]: germanRules,
  [ANSWER_LANGUAGES.EN]: englishRules,
  [ANSWER_LANGUAGES.ES]: spanishRules,
  [ANSWER_LANGUAGES.FR]: frenchRules,
  [ANSWER_LANGUAGES.IT]: italianRules,
  [ANSWER_LANGUAGES.JA]: japaneseRules,
  [ANSWER_LANGUAGES.KO]: koreanRules,
  [ANSWER_LANGUAGES.PT]: portugueseRules,
  [ANSWER_LANGUAGES.RU]: russianRules,
  [ANSWER_LANGUAGES.VI]: vietnameseRules,
  [ANSWER_LANGUAGES.ZH]: chineseRules,
};

/** Rules that read the punctuation the common rules are about to drop. */
const RULES_BEFORE_PUNCTUATION: Record<string, (text: TracedText) => TracedText> = {
  [ANSWER_LANGUAGES.IT]: italianTypedAccents,
};

const TYPOGRAPHIC_APOSTROPHES = /[\u2018\u2019\u02bc\u2032]/gu;
/**
 * Punctuation, except what changes the meaning or the sound: % # & @, an apostrophe inside a word and a
 * mark between two digits (7:30, 1.5).
 */
const IGNORED_PUNCTUATION = /(?!(?<=[\p{L}\p{M}])'(?=\p{L}))(?!(?<=\p{N})[.,:](?=\p{N}))[^\P{P}%#&@]/gu;
const SPACE_BEFORE_PERCENT = /(?<=\p{N})\s+(?=%)/gu;
const SPACES = /\s+/gu;
const OUTER_SPACES = /^\s+|\s+$/gu;
const CJK = "[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー]";
/** Spaces that carry nothing in a language written without them; "1 2" keeps its space. */
const SPACE_BY_CJK = new RegExp(`(?<=${CJK}) | (?=${CJK})`, "gu");

const SPACES_WITHOUT_MEANING: Record<string, RegExp> = {
  [ANSWER_LANGUAGES.JA]: SPACE_BY_CJK,
  [ANSWER_LANGUAGES.ZH]: SPACE_BY_CJK,
};

/**
 * The key of a text with each character's place in the original. Punctuation goes before the language
 * rules run, so they read the same words with or without it, and a key reads as itself. Korean keeps
 * its spaces here: they tell where a number word starts.
 */
export function traceAnswer(text: string, language: string): TracedText {
  const base = baseLanguageOf(language);
  let traced = rewrite(traceText(text), TYPOGRAPHIC_APOSTROPHES, "'");
  traced = RULES_BEFORE_PUNCTUATION[base]?.(traced) ?? traced;
  traced = rewrite(traced, IGNORED_PUNCTUATION, " ");
  traced = rewrite(traced, SPACES, " ");
  traced = rewrite(traced, OUTER_SPACES, "");
  const spacing = SPACES_WITHOUT_MEANING[base];
  if (spacing) traced = rewrite(traced, spacing, "");
  traced = LANGUAGE_RULES[base]?.(traced) ?? traced;
  // Last, so that a number a rule has just written joins its sign too.
  return joinPercent(traced);
}

export function joinPercent(text: TracedText): TracedText {
  return rewrite(text, SPACE_BEFORE_PERCENT, "");
}

/**
 * Two texts with the same key are the same answer: they sound alike and differ only in how they are
 * written. Accents, tones and voicing marks are kept, because they change what is said.
 */
export function answerKey(text: string, language: string): string {
  const { value } = traceAnswer(text, language);
  return baseLanguageOf(language) === ANSWER_LANGUAGES.KO ? value.replace(SPACES, "") : value;
}
