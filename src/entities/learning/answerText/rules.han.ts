import { rewrite, type TracedText } from "./tracedText";
import { HAN_SIMPLIFIED, HAN_TRADITIONAL } from "./hanSimplified.data";

const DIGITS: Record<string, number> = {
  〇: 0,
  零: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};
const SMALL_UNITS: Record<string, number> = { 十: 10, 百: 100, 千: 1000 };
const BIG_UNITS: Record<string, number> = { 万: 10_000, 億: 100_000_000, 亿: 100_000_000 };

const COUNTING_TWO = "两";
const MULTIPLIED_BY_TWO: ReadonlySet<string> = new Set(["百", "千", "万", "億", "亿"]);

/** Chinese numerals, with any Arabic digits mixed into them ("3万"). */
const NUMERAL_RUN = /(?<![\d.,])[\d〇零一二两三四五六七八九十百千万億亿]+/gu;
const NUMERAL_PARTS = /\d+|[^\d]/gu;
const YEAR_MARK = "年";
const YEAR_LENGTH = 4;
const ZERO_MARKS = /[〇零]/u;

type NumeralStyle = {
  /** Japanese writes 100 and 1000 as a bare 百 and 千. */
  isBareHundredAllowed: boolean;
  /** Chinese reads 一百五 as 150, Japanese reads 百五 as 105. */
  isLastDigitScaled: boolean;
};

const isUnit = (part: string) => SMALL_UNITS[part] !== undefined || BIG_UNITS[part] !== undefined;

/** The value of a well-formed positional numeral, or null: 三四 ("three or four") is not 34. */
function numeralValue(parts: readonly string[], style: NumeralStyle): number | null {
  let total = 0;
  let section = 0;
  let pending: number | null = null;
  let smallest = Number.POSITIVE_INFINITY;
  let lastUnit = 0;
  let hasZero = false;
  for (const [position, part] of parts.entries()) {
    // 两 counts hundreds and more; after 十 or at the end it is the weight unit, not a two.
    // Digits inside a numeral only count units ("3万"); "十1" is not eleven.
    if (/^\d/.test(part) && !isUnit(parts[position + 1] ?? "")) return null;
    if (part === COUNTING_TWO && !MULTIPLIED_BY_TWO.has(parts[position + 1] ?? "")) return null;
    const digit: number | undefined = /^\d/.test(part) ? Number(part) : DIGITS[part];
    const small = SMALL_UNITS[part];
    const big = BIG_UNITS[part];
    if (digit !== undefined) {
      if (pending !== null) return null;
      if (digit === 0) {
        if (total + section === 0) return null;
        hasZero = true;
      } else pending = digit;
    } else if (small !== undefined) {
      const isOneImplied = section === 0 && (small === 10 || style.isBareHundredAllowed);
      const count: number | null =
        pending ?? (isOneImplied || (style.isBareHundredAllowed && small < smallest) ? 1 : null);
      if (count === null || small >= smallest) return null;
      section += count * small;
      pending = null;
      smallest = small;
      lastUnit = small;
      hasZero = false;
    } else if (big !== undefined) {
      const count: number = section + (pending ?? 0);
      if (count === 0) return null;
      total = big === BIG_UNITS["万"] ? total + count * big : (total + count) * big;
      section = 0;
      pending = null;
      smallest = Number.POSITIVE_INFINITY;
      lastUnit = big;
      hasZero = false;
    }
  }
  const isScaled = style.isLastDigitScaled && lastUnit >= 100 && !hasZero;
  return total + section + (pending ?? 0) * (isScaled ? lastUnit / 10 : 1);
}

/** Digits read one by one are a number only when they can be nothing else: 二〇二六, or four before 年. */
function digitByDigit(run: string, isYear: boolean): string {
  const digits = [...run].map((character) => DIGITS[character]);
  if (digits.some((digit) => digit === undefined)) return run;
  const isOneNumber =
    digits.length === 1 || ZERO_MARKS.test(run) || (isYear && digits.length === YEAR_LENGTH);
  return isOneNumber ? digits.join("") : run;
}

/** The digits a numeral run stands for, or the run itself when it is not one number. */
function digitsOf(run: string, isYear: boolean, style: NumeralStyle): string {
  if (/^\d+$/.test(run)) return run;
  const parts = run.match(NUMERAL_PARTS) ?? [];
  if (!parts.some(isUnit)) return digitByDigit(run, isYear);
  const number = numeralValue(parts, style);
  return number === null ? run : String(number);
}

function digitsForNumerals(text: TracedText, style: NumeralStyle): TracedText {
  return rewrite(text, NUMERAL_RUN, (run, offset, value) =>
    digitsOf(run, value[offset + run.length] === YEAR_MARK, style),
  );
}

let simplified: ReadonlyMap<string, string> | undefined;

/** Built on first use: the table is large and most pages never check a Chinese answer. */
function simplifiedOf(character: string): string {
  if (!simplified) {
    const targets = Array.from(HAN_SIMPLIFIED);
    simplified = new Map(Array.from(HAN_TRADITIONAL, (source, i) => [source, targets[i] ?? source]));
  }
  return simplified.get(character) ?? character;
}

const HAN_CHARACTER = /\p{Script=Han}/gu;
/** Said the same (tā), and a listener cannot tell which was written. 妳 is said like 你. */
const SPOKEN_PRONOUNS = /[她它牠祂]/gu;
const FEMININE_YOU = /妳/gu;
/** 百分之五十 and 百分之百: the number follows its sign. */
const PERCENT_OF = /百分之(百|\d+(?:\.\d+)?|[〇零一二两三四五六七八九十]+)/gu;
const WHOLE = "百";
const CHINESE: NumeralStyle = { isBareHundredAllowed: false, isLastDigitScaled: true };

function percentOf(match: string): string {
  const number = match.slice("百分之".length);
  if (number === WHOLE) return "100%";
  const digits = number.includes(".") ? number : digitsOf(number, false, CHINESE);
  return /^[\d.]+$/.test(digits) ? `${digits}%` : match;
}

export function chineseRules(text: TracedText): TracedText {
  let next = rewrite(text, HAN_CHARACTER, simplifiedOf);
  next = rewrite(next, SPOKEN_PRONOUNS, "他");
  next = rewrite(next, FEMININE_YOU, "你");
  next = rewrite(next, PERCENT_OF, percentOf);
  return digitsForNumerals(next, CHINESE);
}

const KATAKANA = /[ァ-ヶヽヾ]/gu;
/** Katakana and hiragana are laid out alike in Unicode, this far apart. */
const KANA_OFFSET = 0x60;

export function japaneseRules(text: TracedText): TracedText {
  const hiragana = rewrite(text, KATAKANA, (kana) => String.fromCharCode(kana.charCodeAt(0) - KANA_OFFSET));
  return digitsForNumerals(hiragana, { isBareHundredAllowed: true, isLastDigitScaled: false });
}
