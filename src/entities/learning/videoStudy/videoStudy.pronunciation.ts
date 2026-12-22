import { tokenizeText } from "./videoStudy.selectors";

const HAN = /\p{Script=Han}/u;

/** A piece of a sentence with how it is said; `reading` is empty for punctuation and unknown words. */
export type ReadingPart = { text: string; reading: string; isWord: boolean };

/**
 * Lines a sentence up with its readings. The readings are one per Chinese character, or one per word
 * for other scripts: characters do not depend on how a browser splits Chinese into words.
 */
export function readingParts(
  text: string,
  language: string,
  pronunciation: readonly string[] | undefined,
): ReadingPart[] {
  let next = 0;
  return tokenizeText(text, language).map((token) => {
    if (!token.isWord) return { ...token, reading: "" };
    const count = HAN.test(token.text)
      ? [...token.text].filter((character) => HAN.test(character)).length
      : 1;
    const reading = (pronunciation ?? []).slice(next, next + count).join(" ");
    next += count;
    return { ...token, reading };
  });
}

export function hasReadings(pronunciation: readonly string[] | undefined): boolean {
  return (pronunciation ?? []).some((reading) => reading.length > 0);
}
