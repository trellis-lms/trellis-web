const COMBINING_MARKS = /\p{M}/gu;
const WHITESPACE = /\s+/g;

/** Lower case, no accents (Vietnamese đ included), single spaces: what "same answer" means for typing. */
export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(WHITESPACE, " ")
    .trim();
}
