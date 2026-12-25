import { NUMBER_WORDS } from "./numberWords.data";
import { percentRule } from "./rules.percent";
import { rewrite, type TracedText } from "./tracedText";

const ONES = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const TENS = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const WHOLE_WORDS: Record<string, string> = { okay: "ok", mister: "mr", doctor: "dr" };

const START = "(?<![\\p{L}\\p{N}'])";
const END = "(?![\\p{L}\\p{N}'])";
const NUMBER = new RegExp(
  `${START}(?:(?:${TENS.join("|")})(?:[\\s-]+(?:${ONES.slice(1, 10).join("|")}))?|${ONES.join("|")})${END}`,
  "gu",
);
const SPELLED = new RegExp(`${START}(?:${Object.keys(WHOLE_WORDS).join("|")})${END}`, "gu");
const PERCENT = new RegExp(`(?<=\\d)\\s*(?:percent|per cent)${END}`, "gu");

function numberValue(words: string): string {
  const [first = "", second] = words.split(/[\s-]+/);
  const tens = TENS.indexOf(first);
  if (tens < 0) return String(ONES.indexOf(first));
  return String((tens + 2) * 10 + (second ? ONES.indexOf(second) : 0));
}

export function englishRules(text: TracedText): TracedText {
  let next = rewrite(text, SPELLED, (word) => WHOLE_WORDS[word] ?? word);
  next = rewrite(next, NUMBER, numberValue);
  return rewrite(next, PERCENT, "%");
}

/** Spellings a keyboard without the letter gives. */
function letterRules(letters: Record<string, string>): (text: TracedText) => TracedText {
  const pattern = new RegExp(`[${Object.keys(letters).join("")}]`, "gu");
  return (text) => rewrite(text, pattern, (letter) => letters[letter] ?? letter);
}

export const germanRules = letterRules({ ß: "ss", ä: "ae", ö: "oe", ü: "ue" });
export const frenchRules = letterRules({ œ: "oe", æ: "ae", î: "i", û: "u" });
const russianLetters = letterRules({ ё: "е" });
const russianPercent = percentRule("процент(?:а|ов)?", NUMBER_WORDS.ru, (word) => word.replaceAll("ё", "е"));

export const russianRules = (text: TracedText): TracedText => russianPercent(russianLetters(text));
