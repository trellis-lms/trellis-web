import { NUMBER_WORDS, type NumberWords } from "./numberWords.data";
import { rewrite, type TracedText } from "./tracedText";

/**
 * The percent words of a language written as the sign, only after a number. A number still in words
 * counts too, so that "cincuenta %" and "cincuenta por ciento" are one answer.
 */
export function percentRule(
  phrase: string,
  numbers: NumberWords,
  spelt: (word: string) => string = (word) => word,
): (text: TracedText) => TracedText {
  const words = numbers.map(([word]) => spelt(word)).join("|");
  const pattern = new RegExp(
    `(?<=(?:\\p{N}|(?<![\\p{L}\\p{M}])(?:${words}))\\s*)(?<![\\p{L}\\p{M}])(?:${phrase})(?![\\p{L}\\p{M}\\p{N}])`,
    "gu",
  );
  return (text) => rewrite(text, pattern, "%");
}

export const spanishPercent = percentRule("por ciento", NUMBER_WORDS.es);
export const portuguesePercent = percentRule("por cento", NUMBER_WORDS.pt);
