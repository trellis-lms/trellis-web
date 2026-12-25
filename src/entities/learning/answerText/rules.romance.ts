import { NUMBER_WORDS } from "./numberWords.data";
import { percentRule, portuguesePercent, spanishPercent } from "./rules.percent";
import { rewrite, type TracedText } from "./tracedText";

const START = "(?<![\\p{L}\\p{M}\\p{N}'])";
const END = "(?![\\p{L}\\p{M}\\p{N}'])";

function wordRules(spellings: Record<string, string>): (text: TracedText) => TracedText {
  const pattern = new RegExp(`${START}(?:${Object.keys(spellings).join("|")})${END}`, "gu");
  return (text) => rewrite(text, pattern, (word) => spellings[word] ?? word);
}

/** Spellings the 2010 reform dropped, still common in print, and the usual abbreviations. */
const spanishWords = wordRules({
  sólo: "solo",
  éste: "este",
  ésta: "esta",
  éstos: "estos",
  éstas: "estas",
  ése: "ese",
  ésa: "esa",
  ésos: "esos",
  ésas: "esas",
  aquél: "aquel",
  aquélla: "aquella",
  aquéllos: "aquellos",
  aquéllas: "aquellas",
  guión: "guion",
  sr: "señor",
  sra: "señora",
  dr: "doctor",
  ud: "usted",
  uds: "ustedes",
});

export const spanishRules = (text: TracedText): TracedText => spanishPercent(spanishWords(text));

const portugueseWords = wordRules({ sr: "senhor", sra: "senhora", dr: "doutor" });
const TREMA = /ü/gu;

export const portugueseRules = (text: TracedText): TracedText =>
  portuguesePercent(portugueseWords(rewrite(text, TREMA, "u")));

/** Italian says both accents on a final vowel alike, and writers mix them. */
const GRAVE_FOR: Record<string, string> = { á: "à", é: "è", í: "ì", ó: "ò", ú: "ù" };
const ACUTE = /[áéíóú]/gu;
const foldAcute = (word: string) => word.replace(ACUTE, (vowel) => GRAVE_FOR[vowel] ?? vowel);

const ACCENTED_FOR: Record<string, string> = { a: "à", e: "è", i: "ì", o: "ò", u: "ù" };
/** Words cut short, whose apostrophe marks the lost end and not an accent. */
const APOCOPES = ["po", "mo", "di", "da", "fa", "sta", "va", "be", "to", "ve"];
const TYPED_ACCENT = new RegExp(
  `[aeiou]'(?<!${START}(?:${APOCOPES.join("|")})')(?![\\p{L}\\p{M}\\p{N}'])`,
  "gu",
);
/** An apostrophe opening a word is a quotation mark, so the one closing it is no accent. */
const OPENING_QUOTE = /(?<![\p{L}\p{M}])'(?=\p{L})/u;

/** Reads "perche'" as "perchè". It has to run while the apostrophe is still there. */
export function italianTypedAccents(text: TracedText): TracedText {
  if (OPENING_QUOTE.test(text.value)) return text;
  return rewrite(text, TYPED_ACCENT, (match) => ACCENTED_FOR[match.charAt(0)] ?? match);
}

const italianPercent = percentRule("per cento", NUMBER_WORDS.it, foldAcute);

export const italianRules = (text: TracedText): TracedText =>
  italianPercent(rewrite(text, ACUTE, (vowel) => GRAVE_FOR[vowel] ?? vowel));
