/**
 * The words of a line a visitor can tap on the phone home page: which line, and each tappable piece
 * as the range of words it covers. Meanings are under `home.phone.words.<key>`.
 */
export const STAGE_WORDS = [
  { key: "could", from: 0, to: 1 },
  { key: "i", from: 1, to: 2 },
  { key: "interest", from: 2, to: 5 },
  { key: "some", from: 5, to: 6 },
  { key: "peppermint", from: 6, to: 7 },
  { key: "tea", from: 7, to: 8 },
] as const;
