import { rewrite, type TracedText } from "./tracedText";

/*
 * Korean counts with two sets of number words, and the counter decides which. A word becomes digits
 * only in front of a counter that takes its set, so 삼 시 never equals 세 시 although both could be
 * written "3시". 분 and 번 take both (minutes or people, times or a number), so they take only the set
 * that gives the usual reading of the digits: Sino-Korean for 분, native for 번.
 */
const NATIVE_TENS: Record<string, number> = {
  열: 10,
  스물: 20,
  서른: 30,
  마흔: 40,
  쉰: 50,
  예순: 60,
  일흔: 70,
  여든: 80,
  아흔: 90,
};
const NATIVE_ONES: Record<string, number> = {
  한: 1,
  두: 2,
  세: 3,
  네: 4,
  다섯: 5,
  여섯: 6,
  일곱: 7,
  여덟: 8,
  아홉: 9,
};
/** 20 with no ones after it, and the months that drop a consonant. */
const NATIVE_ALONE: Record<string, number> = { 스무: 20 };
const SPECIAL_MONTHS: Record<string, number> = { 유: 6, 시: 10 };
const SINO_DIGITS: Record<string, number> = {
  일: 1,
  이: 2,
  삼: 3,
  사: 4,
  오: 5,
  육: 6,
  칠: 7,
  팔: 8,
  구: 9,
};
const SINO_UNITS: Record<string, number> = { 십: 10, 백: 100, 천: 1000 };
const SINO_TEN_THOUSAND = "만";

const NATIVE_COUNTERS = "시간|시|개(?!\\s*월)|명|살|마리|번|권|잔|병|장|대|그릇|켤레|송이|달";
const SINO_COUNTERS = "개\\s*월|주일|인분|학년|퍼센트|분|원|년|월|일|초|층|호|세|%";

const alternatives = (words: Record<string, number>) => Object.keys(words).join("|");
const WORD_START = "(?<![\\p{L}\\p{N}])";
const NATIVE_NUMBER = new RegExp(
  `${WORD_START}(?:(?:${alternatives(NATIVE_TENS)})(?:\\s*(?:${alternatives(NATIVE_ONES)}))?|${alternatives(NATIVE_ALONE)}|${alternatives(NATIVE_ONES)})(?=\\s*(?:${NATIVE_COUNTERS}))`,
  "gu",
);
const SINO_NUMBER = new RegExp(
  `${WORD_START}(?:[일이삼사오육칠팔구십백천만]\\s*)*[일이삼사오육칠팔구십백천만](?=\\s*(?:${SINO_COUNTERS}))`,
  "gu",
);
const SPECIAL_MONTH = new RegExp(`${WORD_START}(?:${alternatives(SPECIAL_MONTHS)})(?=\\s*월)`, "gu");

function nativeValue(words: string): string {
  const compact = words.replace(/\s/g, "");
  const alone = NATIVE_ALONE[compact] ?? NATIVE_ONES[compact];
  if (alone !== undefined) return String(alone);
  const [ten = "", value = 0] = Object.entries(NATIVE_TENS).find(([word]) => compact.startsWith(word)) ?? [];
  return String(value + (NATIVE_ONES[compact.slice(ten.length)] ?? 0));
}

/** A positional Sino-Korean number, or the words unchanged when they are not one (일일, 이삼). */
function sinoValue(words: string): string {
  let total = 0;
  let section = 0;
  let pending = 0;
  let smallest = Number.POSITIVE_INFINITY;
  for (const character of words.replace(/\s/g, "")) {
    const digit = SINO_DIGITS[character];
    const unit = SINO_UNITS[character];
    if (digit !== undefined) {
      if (pending) return words;
      pending = digit;
    } else if (unit !== undefined) {
      if (unit >= smallest) return words;
      section += (pending || 1) * unit;
      pending = 0;
      smallest = unit;
    } else if (character === SINO_TEN_THOUSAND) {
      if (total) return words;
      total = (section + pending || 1) * 10_000;
      section = 0;
      pending = 0;
      smallest = Number.POSITIVE_INFINITY;
    }
  }
  return String(total + section + pending);
}

export function koreanRules(text: TracedText): TracedText {
  let next = rewrite(text, SPECIAL_MONTH, (word) => String(SPECIAL_MONTHS[word]));
  next = rewrite(next, NATIVE_NUMBER, nativeValue);
  return rewrite(next, SINO_NUMBER, sinoValue);
}
