import { DEFAULT_REVIEW_LANGUAGE } from "./review.constants";

const MIN_STEMMED_LENGTH = 3;

/**
 * The base form of a saved word, so "passions" joins the card of "passion". A plain English plural
 * rule is enough for the mock; the backend replaces it with a real lemmatiser, and other languages
 * keep the word as written.
 */
export function lemmaOf(surface: string, language: string): string {
  const words = surface.trim().toLowerCase().split(/\s+/);
  const last = words.pop() ?? "";
  if (language !== DEFAULT_REVIEW_LANGUAGE || last.length <= MIN_STEMMED_LENGTH)
    return [...words, last].join(" ");
  let stem = last;
  if (/[^aeiou]ies$/.test(last)) stem = `${last.slice(0, -3)}y`;
  else if (/(ss|x|z|ch|sh)es$/.test(last)) stem = last.slice(0, -2);
  else if (/[^su]s$/.test(last)) stem = last.slice(0, -1);
  return [...words, stem].join(" ");
}
