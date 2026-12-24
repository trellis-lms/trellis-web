const COMBINING_MARKS = /\p{M}/gu;
const WHITESPACE = /\s+/g;

/**
 * Lower case, no accents (Vietnamese đ included), single spaces: for SEARCH only. Never judge an answer
 * with it, since it reads "ma" as "má" and "かき" as "がき"; use `entities/learning/answerText`.
 */
export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(WHITESPACE, " ")
    .trim();
}
