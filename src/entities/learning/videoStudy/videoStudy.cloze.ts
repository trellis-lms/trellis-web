import { isSameAnswer } from "../answerText/answerAlignment";
import { CJK_LANGUAGES, VIDEO_STUDY_LIMITS } from "./videoStudy.constants";
import { piecesBetween } from "./videoStudy.pronunciation";
import { tokenizeText } from "./videoStudy.selectors";
import type { ClozePart, ReadingPiece } from "./videoStudy.types";

/**
 * Function words that never become blanks. Fixed, small and English-only on purpose: the mock has
 * no language model, and for other languages the length rule alone applies.
 */
const STOP_WORDS: ReadonlySet<string> = new Set([
  "about",
  "after",
  "also",
  "been",
  "from",
  "have",
  "into",
  "just",
  "more",
  "that",
  "their",
  "them",
  "then",
  "there",
  "they",
  "this",
  "were",
  "what",
  "when",
  "will",
  "with",
  "would",
  "your",
]);

/**
 * Chooses which words to hide: content words of at least `MIN_BLANK_LENGTH` characters, spread evenly
 * through the sentence, at most `MAX_BLANKS`. A fixed rule, so the same sentence always hides the
 * same words.
 */
export function buildCloze(
  text: string,
  language: string,
  maxBlanks: number = VIDEO_STUDY_LIMITS.MAX_BLANKS,
  pieces?: readonly ReadingPiece[],
): ClozePart[] {
  const tokens = tokenizeText(text, language);
  const minLength = CJK_LANGUAGES.includes(language.split("-")[0] ?? language)
    ? VIDEO_STUDY_LIMITS.MIN_BLANK_LENGTH_CJK
    : VIDEO_STUDY_LIMITS.MIN_BLANK_LENGTH;
  const candidates = tokens
    .map((token, index) => ({ token, index }))
    .filter(
      ({ token }) =>
        token.isWord && token.text.length >= minLength && !STOP_WORDS.has(token.text.toLocaleLowerCase()),
    );
  const count = Math.min(maxBlanks, candidates.length);
  const chosen = new Set<number>();
  for (let slot = 0; slot < count; slot += 1) {
    const pick = candidates[Math.floor(((slot + 0.5) * candidates.length) / count)];
    if (pick) chosen.add(pick.index);
  }

  const parts: ClozePart[] = [];
  let slot = 0;
  let pending = "";
  let at = 0;
  tokens.forEach((token, index) => {
    const from = at;
    at += token.text.length;
    if (chosen.has(index)) {
      if (pending) parts.push({ kind: "text", text: pending });
      pending = "";
      const read = piecesBetween(text, pieces, from, at);
      parts.push({ kind: "blank", answer: token.text, slot, ...(read ? { pieces: read } : {}) });
      slot += 1;
    } else {
      pending += token.text;
    }
  });
  if (pending) parts.push({ kind: "text", text: pending });
  return parts;
}

/** Whether a typed answer says the hidden word, in any spelling that sounds the same. */
export function isClozeAnswerCorrect(
  typed: string,
  answer: string,
  language: string,
  pieces?: readonly ReadingPiece[],
): boolean {
  return isSameAnswer(typed, answer, language, pieces);
}
