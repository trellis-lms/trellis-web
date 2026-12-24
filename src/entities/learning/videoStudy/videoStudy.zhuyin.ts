/**
 * Pinyin to zhuyin, for readings kept only as pinyin (a saved card keeps one list). The mapping is the
 * standard one between the two systems, so it needs no dictionary: a syllable that does not parse is
 * returned as it came, never guessed.
 */

/** The tone-marked vowels, each with its plain vowel and tone. */
// prettier-ignore
const TONE_MARKS: Readonly<Record<string, readonly [vowel: string, tone: number]>> = {
  ā: ["a", 1], á: ["a", 2], ǎ: ["a", 3], à: ["a", 4],
  ē: ["e", 1], é: ["e", 2], ě: ["e", 3], è: ["e", 4],
  ī: ["i", 1], í: ["i", 2], ǐ: ["i", 3], ì: ["i", 4],
  ō: ["o", 1], ó: ["o", 2], ǒ: ["o", 3], ò: ["o", 4],
  ū: ["u", 1], ú: ["u", 2], ǔ: ["u", 3], ù: ["u", 4],
  ǖ: ["ü", 1], ǘ: ["ü", 2], ǚ: ["ü", 3], ǜ: ["ü", 4],
};

const NEUTRAL_TONE = 5;
/** Zhuyin writes the first tone bare and the neutral tone as a dot in front of the syllable. */
const TONE_SIGNS: Readonly<Record<number, string>> = { 1: "", 2: "ˊ", 3: "ˇ", 4: "ˋ", 5: "" };
const NEUTRAL_SIGN = "˙";

/** Longest first, so `zh` is taken before `z`. */
// prettier-ignore
const INITIALS: readonly (readonly [pinyin: string, zhuyin: string])[] = [
  ["zh", "ㄓ"], ["ch", "ㄔ"], ["sh", "ㄕ"],
  ["b", "ㄅ"], ["p", "ㄆ"], ["m", "ㄇ"], ["f", "ㄈ"], ["d", "ㄉ"], ["t", "ㄊ"], ["n", "ㄋ"], ["l", "ㄌ"],
  ["g", "ㄍ"], ["k", "ㄎ"], ["h", "ㄏ"], ["j", "ㄐ"], ["q", "ㄑ"], ["x", "ㄒ"], ["r", "ㄖ"],
  ["z", "ㄗ"], ["c", "ㄘ"], ["s", "ㄙ"],
];

/** Initials after which a bare `i` is no vowel at all (zhi, ci, ri): zhuyin writes the initial alone. */
const BUZZING_INITIALS = new Set(["zh", "ch", "sh", "r", "z", "c", "s"]);
/** Initials after which pinyin writes ü as u (ju, que, xuan). */
const PALATAL_INITIALS = new Set(["j", "q", "x"]);

/** How pinyin spells a syllable with no initial, back to its full final. */
// prettier-ignore
const ZERO_INITIAL: Readonly<Record<string, string>> = {
  yi: "i", ya: "ia", yo: "io", ye: "ie", yai: "iai", yao: "iao", you: "iou", yan: "ian", yin: "in",
  yang: "iang", ying: "ing", yong: "iong", yu: "ü", yue: "üe", yuan: "üan", yun: "ün",
  wu: "u", wa: "ua", wo: "uo", wai: "uai", wei: "uei", wan: "uan", wen: "uen", wang: "uang", weng: "ueng",
};

/** Finals pinyin shortens after an initial. */
const SHORTENED: Readonly<Record<string, string>> = { iu: "iou", ui: "uei", un: "uen" };

// prettier-ignore
const FINALS: Readonly<Record<string, string>> = {
  a: "ㄚ", o: "ㄛ", e: "ㄜ", ê: "ㄝ", ai: "ㄞ", ei: "ㄟ", ao: "ㄠ", ou: "ㄡ",
  an: "ㄢ", en: "ㄣ", ang: "ㄤ", eng: "ㄥ", er: "ㄦ", ong: "ㄨㄥ",
  i: "ㄧ", ia: "ㄧㄚ", io: "ㄧㄛ", ie: "ㄧㄝ", iai: "ㄧㄞ", iao: "ㄧㄠ", iou: "ㄧㄡ",
  ian: "ㄧㄢ", in: "ㄧㄣ", iang: "ㄧㄤ", ing: "ㄧㄥ", iong: "ㄩㄥ",
  u: "ㄨ", ua: "ㄨㄚ", uo: "ㄨㄛ", uai: "ㄨㄞ", uei: "ㄨㄟ", uan: "ㄨㄢ", uen: "ㄨㄣ",
  uang: "ㄨㄤ", ueng: "ㄨㄥ",
  ü: "ㄩ", üe: "ㄩㄝ", üan: "ㄩㄢ", ün: "ㄩㄣ",
};

const ERHUA = "r";
const ERHUA_SIGN = "ㄦ";

/** The plain letters and the tone; `v` and `u:` are how ü is typed without the letter. */
function untone(syllable: string): [letters: string, tone: number] {
  let tone = NEUTRAL_TONE;
  const letters = [...syllable.normalize("NFC").toLowerCase().replace(/u:|v/g, "ü")]
    .map((character) => {
      const mark = TONE_MARKS[character];
      if (!mark) return character;
      tone = mark[1];
      return mark[0];
    })
    .join("");
  return [letters, tone];
}

function zhuyinOfLetters(letters: string): string | null {
  const whole = ZERO_INITIAL[letters];
  if (whole) return FINALS[whole] ?? null;
  if (FINALS[letters]) return FINALS[letters];
  const initial = INITIALS.find(([pinyin]) => letters.startsWith(pinyin));
  if (!initial) return null;
  const [pinyin, sign] = initial;
  let final = letters.slice(pinyin.length);
  if (final === "i" && BUZZING_INITIALS.has(pinyin)) return sign;
  if (PALATAL_INITIALS.has(pinyin) && final.startsWith("u")) final = `ü${final.slice(1)}`;
  final = SHORTENED[final] ?? final;
  const finalSign = FINALS[final];
  return finalSign ? sign + finalSign : null;
}

/** One pinyin syllable in zhuyin, or the syllable unchanged when it is not pinyin. */
export function zhuyinOfSyllable(syllable: string): string {
  const [letters, tone] = untone(syllable);
  let body = zhuyinOfLetters(letters);
  let erhua = "";
  // A syllable with the erhua r (huìr) is its own syllable, toned, followed by ㄦ.
  if (!body && letters.length > 1 && letters.endsWith(ERHUA)) {
    body = zhuyinOfLetters(letters.slice(0, -1));
    erhua = ERHUA_SIGN;
  }
  if (!body) return syllable;
  return (tone === NEUTRAL_TONE ? NEUTRAL_SIGN + body : body + TONE_SIGNS[tone]) + erhua;
}

/** A reading of one or more space-separated pinyin syllables, in zhuyin. */
export const zhuyinOfPinyin = (reading: string): string =>
  reading
    .split(" ")
    .map((syllable) => (syllable ? zhuyinOfSyllable(syllable) : syllable))
    .join(" ");
