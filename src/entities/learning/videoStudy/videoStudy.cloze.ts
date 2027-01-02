import { CJK_LANGUAGES, CONTENT_LANGUAGES, VIDEO_STUDY_LIMITS } from "./videoStudy.constants";
import { ELIDED_PREFIXES, FUNCTION_WORDS } from "./videoStudy.functionWords";
import { baseLanguageOf } from "./videoStudy.languages";
import { tokenizeText } from "./videoStudy.selectors";
import type { ClozePart } from "./videoStudy.types";

/**
 * Splits "dell'acqua" or "l'homme", which the segmenter keeps whole, so that the article stays in view.
 * Only listed prefixes are split: "aujourd'hui" is one word.
 */
function elidedLength(word: string, language: string): number {
  const found = /^(\p{L}+)['\u2019](?=\p{L})/u.exec(word);
  const prefix = found?.[1]?.toLocaleLowerCase() ?? "";
  return found && ELIDED_PREFIXES[language]?.has(prefix) ? found[0].length : 0;
}

/**
 * Chooses which words to hide: content words of at least `MIN_BLANK_LENGTH` characters, spread evenly
 * through the sentence, at most `MAX_BLANKS`. A fixed rule, so the same sentence always hides the
 * same words.
 */
export function buildCloze(
  text: string,
  language: string,
  maxBlanks: number = VIDEO_STUDY_LIMITS.MAX_BLANKS,
): ClozePart[] {
  const tokens = tokenizeText(text, language);
  const base = baseLanguageOf(language);
  const functionWords = FUNCTION_WORDS[base] ?? FUNCTION_WORDS[CONTENT_LANGUAGES.EN];
  const minLength = CJK_LANGUAGES.includes(base)
    ? VIDEO_STUDY_LIMITS.MIN_BLANK_LENGTH_CJK
    : VIDEO_STUDY_LIMITS.MIN_BLANK_LENGTH;
  const candidates = tokens.flatMap((token, index) => {
    const skip = elidedLength(token.text, base);
    const word = token.text.slice(skip);
    const isBlankable =
      token.isWord && word.length >= minLength && !functionWords?.has(word.toLocaleLowerCase());
    return isBlankable ? [{ index, skip }] : [];
  });
  const count = Math.min(maxBlanks, candidates.length);
  /** Token index to the length of the elided article left out of its blank. */
  const chosen = new Map<number, number>();
  for (let slot = 0; slot < count; slot += 1) {
    const pick = candidates[Math.floor(((slot + 0.5) * candidates.length) / count)];
    if (pick) chosen.set(pick.index, pick.skip);
  }

  const parts: ClozePart[] = [];
  let slot = 0;
  let pending = "";
  let at = 0;
  tokens.forEach((token, index) => {
    const from = at;
    at += token.text.length;
    const skip = chosen.get(index);
    if (skip === undefined) {
      pending += token.text;
      return;
    }
    pending += token.text.slice(0, skip);
    if (pending) parts.push({ kind: "text", text: pending });
    pending = "";
    parts.push({ kind: "blank", answer: token.text.slice(skip), slot, start: from + skip, end: at });
    slot += 1;
  });
  if (pending) parts.push({ kind: "text", text: pending });
  return parts;
}
