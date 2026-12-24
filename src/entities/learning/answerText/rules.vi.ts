import { rewrite, type TracedText } from "./tracedText";

const SYLLABLE = /[\p{L}\p{M}]+/gu;
/** Grave, acute, tilde, hook above and dot below: the tones. The other marks make another letter. */
const TONE_MARKS = /[\u0300\u0301\u0303\u0309\u0323]/g;
const LAST_VOWEL = /[aeiouy]\p{M}*(?=[^aeiouy]*$)/u;
/** Where y and i as the only vowel are two spellings of one sound ("tay" and "tai" are not). */
const SOLE_Y = /^(h|k|l|m|s|t|qu)y$/;

/** One spelling for a syllable: the tone mark after the last vowel, wherever it was typed. */
function canonicalSyllable(syllable: string): string {
  const decomposed = syllable.normalize("NFD");
  const tones = decomposed.match(TONE_MARKS) ?? [];
  if (tones.length > 1) return syllable;
  const bare = decomposed.replace(TONE_MARKS, "").normalize("NFC").replace(SOLE_Y, "$1i").normalize("NFD");
  const tone = tones[0] ?? "";
  return bare.replace(LAST_VOWEL, (vowel) => `${vowel}${tone}`).normalize("NFC");
}

const canonical = (words: string) => words.replace(SYLLABLE, canonicalSyllable);
const valuesOf = (words: readonly string[], first: number) =>
  new Map(words.map((word, i) => [canonical(word), first + i]));

const UNITS = valuesOf(["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"], 0);
/** The forms a unit takes after a ten. "năm" is not one of them: "mười năm" is ten years, not 15. */
const AFTER_TENTH = new Map(
  [...UNITS]
    .filter(([, value]) => value !== 0 && value !== 5)
    .concat([
      [canonical("lăm"), 5],
      [canonical("nhăm"), 5],
    ]),
);
const AFTER_TENS = new Map([...AFTER_TENTH, [canonical("mốt"), 1], [canonical("tư"), 4]]);
const TEN = canonical("mười");
const TENS_MARK = canonical("mươi");
/** Counts the tens: "hai mươi" to "chín mươi". */
const TENS_UNITS = [...UNITS].filter(([, value]) => value > 1).map(([word]) => word);

const either = (words: Iterable<string>) => [...words].join("|");
const START = "(?<![\\p{L}\\p{M}\\p{N}])";
const END = "(?![\\p{L}\\p{M}\\p{N}])";
const GAP = "[\\s-]+";
const NUMBER = new RegExp(
  `${START}(?:(?:${either(TENS_UNITS)})${GAP}${TENS_MARK}(?:${GAP}(?:${either(AFTER_TENS.keys())}))?|${TEN}(?:${GAP}(?:${either(AFTER_TENTH.keys())}))?|${either(UNITS.keys())})${END}`,
  "gu",
);
/** "thứ tư" is Wednesday, very often written "thứ 4"; elsewhere a lone "tư" is not a number. */
const ORDINAL_FOUR = new RegExp(`(?<=${START}${canonical("thứ")}${GAP})${canonical("tư")}${END}`, "gu");
const PERCENT = new RegExp(`(?<=\\d)\\s*${canonical("phần trăm")}${END}`, "gu");

function numberValue(words: string): string {
  const [first = "", second, third] = words.split(/[\s-]+/);
  if (first === TEN) return String(10 + (second ? (AFTER_TENTH.get(second) ?? 0) : 0));
  if (second === TENS_MARK) {
    return String((UNITS.get(first) ?? 0) * 10 + (third ? (AFTER_TENS.get(third) ?? 0) : 0));
  }
  return String(UNITS.get(first) ?? first);
}

export function vietnameseRules(text: TracedText): TracedText {
  let next = rewrite(text, SYLLABLE, canonicalSyllable);
  next = rewrite(next, ORDINAL_FOUR, "4");
  next = rewrite(next, NUMBER, numberValue);
  return rewrite(next, PERCENT, "%");
}
