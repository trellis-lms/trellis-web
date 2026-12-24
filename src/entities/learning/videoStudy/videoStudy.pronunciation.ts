import { baseLanguageOf, ANSWER_LANGUAGES } from "../answerText/answerText.constants";
import { CONTENT_LANGUAGES, READING_STYLES, type ReadingStyle } from "./videoStudy.constants";
import { tokenizeText, type TextToken } from "./videoStudy.selectors";
import type { ReadingPiece, TranscriptSegment } from "./videoStudy.types";
import { zhuyinOfPinyin } from "./videoStudy.zhuyin";

const HAN = /\p{Script=Han}/u;
const BOPOMOFO = /\p{Script=Bopomofo}/u;
const TRADITIONAL_SUBTAGS = /-(tw|hant)\b/i;

/** A stretch of a line with how it is said; `reading` is empty for punctuation and unknown words. */
export type ReadingPart = { text: string; reading: string; isUncertain: boolean };

export type ReadingGroup = {
  /** Index of the first of `tokens` in `tokenizeText(text, language)`. */
  start: number;
  /** One token, or several when a piece crosses a token edge. */
  tokens: TextToken[];
  /** The pieces of the group in order; their texts joined are the tokens' texts joined. */
  parts: ReadingPart[];
  /** The whole group's reading as one string, for showing it under the word; empty when unknown. */
  reading: string;
};

/**
 * The pieces, only when they spell the text exactly. Anything else means the line changed or the
 * result is for another line, and a shifted reading is worse than none.
 */
export function matchingPieces(
  text: string,
  pieces: readonly ReadingPiece[] | undefined,
): readonly ReadingPiece[] | undefined {
  if (!pieces?.length) return undefined;
  return pieces.map((piece) => piece.text).join("") === text ? pieces : undefined;
}

/** The script a language is usually taught with. */
export const defaultReadingStyle = (language: string): ReadingStyle =>
  language === CONTENT_LANGUAGES.ZH_TW || TRADITIONAL_SUBTAGS.test(language)
    ? READING_STYLES.ZHUYIN
    : READING_STYLES.PINYIN;

/** A piece's reading in the chosen Chinese style; a piece with only one reading shows that one. */
export function readingOf(piece: ReadingPiece, style: ReadingStyle): string {
  const { kana, pinyin, zhuyin, ipa } = piece.readings ?? {};
  const chinese = style === READING_STYLES.ZHUYIN ? (zhuyin ?? pinyin) : (pinyin ?? zhuyin);
  return chinese ?? kana ?? ipa ?? "";
}

const isRead = (piece: ReadingPiece) => Object.values(piece.readings ?? {}).some(Boolean);

export function hasReadings(segments: readonly Pick<TranscriptSegment, "text" | "pieces">[]): boolean {
  return segments.some((segment) => matchingPieces(segment.text, segment.pieces)?.some(isRead));
}

/** The same question for a saved card, which keeps the backend's list instead of pieces. */
export function hasCardReadings(pronunciation: readonly string[] | undefined): boolean {
  return (pronunciation ?? []).some((reading) => reading.length > 0);
}

/**
 * The pieces of `text.slice(from, to)`. A piece with a reading that reaches over an edge loses it:
 * part of a word is not read as the whole word.
 */
export function piecesBetween(
  text: string,
  pieces: readonly ReadingPiece[] | undefined,
  from: number,
  to: number,
): ReadingPiece[] | undefined {
  const found: ReadingPiece[] = [];
  let start = 0;
  for (const piece of matchingPieces(text, pieces) ?? []) {
    const end = start + piece.text.length;
    if (start >= from && end <= to) found.push(piece);
    else if (start < to && end > from)
      found.push({ text: text.slice(Math.max(start, from), Math.min(end, to)) });
    start = end;
  }
  return found.length ? found : undefined;
}

/** Kana covers only the kanji, so a whole-word reading takes the other characters from the text. */
function joinedReading(parts: readonly ReadingPart[], isKana: boolean): string {
  if (!parts.some((part) => part.reading)) return "";
  if (isKana) return parts.map((part) => part.reading || part.text).join("");
  return parts
    .map((part) => part.reading)
    .filter(Boolean)
    .join(" ");
}

/**
 * Lines pieces up with the tokens a transcript makes clickable. A piece with a reading is never cut:
 * when it crosses a token edge, the tokens it touches become one group. A piece without a reading is
 * cut wherever a token ends, so it never ties two words together.
 */
export function readingGroups(
  text: string,
  language: string,
  pieces: readonly ReadingPiece[] | undefined,
  style: ReadingStyle = defaultReadingStyle(language),
): ReadingGroup[] {
  const spans: { piece: ReadingPiece; from: number; to: number }[] = [];
  let at = 0;
  for (const piece of matchingPieces(text, pieces) ?? []) {
    spans.push({ piece, from: at, to: at + piece.text.length });
    at += piece.text.length;
  }
  const isKana = baseLanguageOf(language) === ANSWER_LANGUAGES.JA;
  const tokens = tokenizeText(text, language);
  const groups: ReadingGroup[] = [];
  let next = 0;
  let from = 0;
  let to = 0;
  let first = 0;
  tokens.forEach((token, index) => {
    to += token.text.length;
    const inside: typeof spans = [];
    for (let i = next; (spans[i]?.from ?? to) < to; i += 1) {
      const span = spans[i];
      if (span && span.to > from) inside.push(span);
    }
    const last = inside.at(-1);
    if (last && last.to > to && isRead(last.piece)) return;
    const parts: ReadingPart[] = inside.map((span) => ({
      text: text.slice(Math.max(span.from, from), Math.min(span.to, to)),
      reading: readingOf(span.piece, style),
      isUncertain: span.piece.isUncertain === true,
    }));
    if (!spans.length) parts.push({ text: token.text, reading: "", isUncertain: false });
    groups.push({
      start: first,
      tokens: tokens.slice(first, index + 1),
      parts,
      reading: joinedReading(parts, isKana),
    });
    first = index + 1;
    from = to;
    while ((spans[next]?.to ?? Number.POSITIVE_INFINITY) <= from) next += 1;
  });
  return groups;
}

/**
 * The list the backend keeps with a saved word or sentence: one reading per Chinese character, one per
 * word elsewhere, empty where unknown. Japanese is not read character by character, so it is the whole
 * text in kana, and nothing when a kanji has no reading.
 */
export function pronunciationOf(
  text: string,
  language: string,
  pieces: readonly ReadingPiece[] | undefined,
): string[] {
  const matching = matchingPieces(text, pieces);
  if (!matching) return [];
  if (baseLanguageOf(language) === ANSWER_LANGUAGES.JA) {
    const isWhole =
      matching.some(isRead) && matching.every((piece) => isRead(piece) || !HAN.test(piece.text));
    return isWhole ? [matching.map((piece) => piece.readings?.kana ?? piece.text).join("")] : [];
  }
  return readingGroups(text, language, matching).flatMap((group) => {
    const count = group.tokens.reduce((sum, token) => {
      if (!token.isWord) return sum;
      return sum + (HAN.test(token.text) ? [...token.text].filter((c) => HAN.test(c)).length : 1);
    }, 0);
    if (count === 0) return [];
    const readings = group.parts.flatMap((part) =>
      !part.reading ? [] : HAN.test(part.text) ? part.reading.split(" ") : [part.reading],
    );
    const spare = readings.slice(count - 1).join(" ");
    return Array.from({ length: count }, (_, i) => (i === count - 1 ? spare : (readings[i] ?? "")));
  });
}

/** Whether any reading of the lines may be wrong, so a screen can say what its mark means. */
export function hasUncertainReadings(
  segments: readonly Pick<TranscriptSegment, "text" | "pieces">[],
): boolean {
  return segments.some((segment) =>
    matchingPieces(segment.text, segment.pieces)?.some((piece) => piece.isUncertain && isRead(piece)),
  );
}

/**
 * The list for one word of a line, or for several words that share a reading. Nothing when unknown,
 * when the word is read two ways in it, or when a reading is unsure: a card has no way to say so.
 */
export function pronunciationOfWord(
  segment: Pick<TranscriptSegment, "text" | "pieces">,
  word: string,
  language: string,
): string[] {
  const spans = (texts: readonly string[]) => {
    let to = 0;
    return texts.map((text) => ({ text, from: to, to: (to += text.length) }));
  };
  const tokens = spans(tokenizeText(segment.text, language).map((token) => token.text));
  const groups = spans(
    readingGroups(segment.text, language, segment.pieces).map((group) =>
      group.tokens.map((token) => token.text).join(""),
    ),
  );
  const isWord = (span: { text: string }) => span.text === word;
  const places = tokens.some(isWord) ? tokens.filter(isWord) : groups.filter(isWord);
  const found = places.map((place) => {
    const pieces = piecesBetween(segment.text, segment.pieces, place.from, place.to);
    return pieces?.some((piece) => piece.isUncertain) ? [] : pronunciationOf(word, language, pieces);
  });
  const first = found[0] ?? [];
  const isOneReading = found.every((list) => list.join(" ") === first.join(" "));
  return isOneReading && first.every(Boolean) ? first : [];
}

/**
 * A saved sentence's list laid back over its text, to show the card as the transcript was shown. A
 * Japanese list says nothing about which kanji is read how, so it gives none.
 */
export function piecesFromPronunciation(
  text: string,
  language: string,
  pronunciation: readonly string[],
): ReadingPiece[] | undefined {
  if (!pronunciation.length || baseLanguageOf(language) === ANSWER_LANGUAGES.JA) return undefined;
  const isChinese = baseLanguageOf(language) === ANSWER_LANGUAGES.ZH;
  let next = 0;
  const take = (piece: string): ReadingPiece => {
    const reading = pronunciation[next++];
    if (!reading) return { text: piece };
    if (!isChinese) return { text: piece, readings: { ipa: reading } };
    // A card keeps one list, so the other Chinese script is worked out here for the learner's choice.
    return BOPOMOFO.test(reading)
      ? { text: piece, readings: { zhuyin: reading } }
      : { text: piece, readings: { pinyin: reading, zhuyin: zhuyinOfPinyin(reading) } };
  };
  return tokenizeText(text, language).flatMap((token) => {
    if (!token.isWord) return [{ text: token.text }];
    if (!HAN.test(token.text)) return [take(token.text)];
    return [...token.text].map((character) => (HAN.test(character) ? take(character) : { text: character }));
  });
}

/**
 * A saved card's reading as one line, in the learner's Chinese script. The card keeps pinyin, so zhuyin
 * is worked out from it; other languages are shown as kept.
 */
export function cardReadingText(
  pronunciation: readonly string[],
  language: string,
  style: ReadingStyle,
): string {
  const text = pronunciation.join(" ");
  const isZhuyin = baseLanguageOf(language) === ANSWER_LANGUAGES.ZH && style === READING_STYLES.ZHUYIN;
  return isZhuyin && !BOPOMOFO.test(text) ? zhuyinOfPinyin(text) : text;
}
