import { baseLanguageOf } from "../answerText/answerText.constants";
import { tokenizeText } from "./videoStudy.selectors";

const HYPHENS = new Set(["-", "‐", "‑"]);
/** Languages that write an article or pronoun against the next word, as in "l'homme". */
const ELIDING_LANGUAGES = new Set(["fr", "it"]);
const ELISION = /^(?:qu|jusqu|lorsqu|puisqu|dell|nell|dall|sull|all|un|[ldjmtscn])['’](?=\p{L})/iu;

/**
 * The word to look up for a pressed token of a line: a hyphenated compound ("well-known") as one word,
 * and without a French or Italian elided article. `pressed` is kept when it covers several tokens.
 */
export function lookupWord(text: string, language: string, tokenIndex: number, pressed: string): string {
  const tokens = tokenizeText(text, language);
  if (tokens[tokenIndex]?.text !== pressed) return pressed;

  const isJoin = (hyphen: number, word: number) =>
    HYPHENS.has(tokens[hyphen]?.text ?? "") && tokens[word]?.isWord === true;
  let from = tokenIndex;
  while (isJoin(from - 1, from - 2)) from -= 2;
  let to = tokenIndex;
  while (isJoin(to + 1, to + 2)) to += 2;

  const word = tokens
    .slice(from, to + 1)
    .map((token) => token.text)
    .join("");
  return ELIDING_LANGUAGES.has(baseLanguageOf(language)) ? word.replace(ELISION, "") : word;
}
