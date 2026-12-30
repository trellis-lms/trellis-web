/*
 * Text pasted from a PDF or from macOS often arrives decomposed (NFD), and copied documents carry
 * characters nobody can see. Either one stops "Câu 1." from being read, so text is cleaned once,
 * where it enters the editor, and every later step sees the same characters.
 */

/** Zero-width space, word joiner, byte order mark and soft hyphen. */
const INVISIBLE = /[\u200B\u2060\uFEFF\u00AD]/g;
/** Zero-width (non-)joiners, except the ones holding an emoji sequence together. */
const STRAY_JOINERS =
  /[\u200C\u200D](?!\p{Extended_Pictographic})|(?<![\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F])[\u200C\u200D]/gu;

export function normalizeExamText(text: string): string {
  return text.replace(INVISIBLE, "").replace(STRAY_JOINERS, "").normalize("NFC");
}

/** A typed or pasted value, with the caret kept after the same characters it was after. */
export function normalizeExamEdit(value: string, caret: number): { text: string; caret: number } {
  return { text: normalizeExamText(value), caret: normalizeExamText(value.slice(0, caret)).length };
}
