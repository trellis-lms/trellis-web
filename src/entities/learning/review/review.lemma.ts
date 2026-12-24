import { DEFAULT_REVIEW_LANGUAGE } from "./review.constants";

const MIN_STEMMED_LENGTH = 3;

/** Plurals no rule reaches; the same list as the backend's. */
const IRREGULAR_PLURALS: Readonly<Record<string, string>> = {
  children: "child",
  men: "man",
  women: "woman",
  people: "person",
  feet: "foot",
  teeth: "tooth",
  geese: "goose",
  mice: "mouse",
  lice: "louse",
  oxen: "ox",
  knives: "knife",
  wives: "wife",
  lives: "life",
  leaves: "leaf",
  halves: "half",
  wolves: "wolf",
  shelves: "shelf",
  thieves: "thief",
  loaves: "loaf",
  calves: "calf",
  elves: "elf",
  selves: "self",
  potatoes: "potato",
  tomatoes: "tomato",
  heroes: "hero",
  echoes: "echo",
  analyses: "analysis",
  crises: "crisis",
  theses: "thesis",
  phenomena: "phenomenon",
  criteria: "criterion",
};

/**
 * The base form of a saved word, so "passions" joins the card of "passion". It follows the backend's
 * rule: English plurals only, any other language as written. The two must agree, or a word just saved
 * would look unsaved.
 */
export function lemmaOf(surface: string, language: string): string {
  const words = surface.normalize("NFC").trim().toLowerCase().split(/\s+/);
  const last = words.pop() ?? "";
  if (language.split("-", 1)[0]?.toLowerCase() !== DEFAULT_REVIEW_LANGUAGE) return [...words, last].join(" ");
  const irregular = IRREGULAR_PLURALS[last];
  if (irregular) return [...words, irregular].join(" ");
  if (last.length <= MIN_STEMMED_LENGTH) return [...words, last].join(" ");
  let stem = last;
  if (/[^aeiou]ies$/.test(last)) stem = `${last.slice(0, -3)}y`;
  else if (/(ss|x|z|ch|sh)es$/.test(last)) stem = last.slice(0, -2);
  else if (/[^su]s$/.test(last)) stem = last.slice(0, -1);
  return [...words, stem].join(" ");
}
