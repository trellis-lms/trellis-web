/**
 * The seeded shuffle that fixes one attempt's order. FNV-1a turns the attempt id into a 32-bit seed
 * and mulberry32 walks it, so the same attempt always gets the same order and `Math.random` (which
 * could not be replayed after a reload) is never used.
 */
export const ORDER_PRNG = {
  FNV_OFFSET: 0x811c9dc5,
  FNV_PRIME: 0x01000193,
  STEP: 0x6d2b79f5,
  MIX_A: 15,
  MIX_B: 7,
  MIX_C: 61,
  MIX_D: 14,
  RANGE: 0x100000000,
} as const;
/** Separate streams, so turning option shuffling on or off never moves the questions. */
export const ORDER_STREAMS = { QUESTIONS: "questions", GROUPS: "groups", OPTIONS: "options" } as const;
/** Questions outside any group form one implicit group, keyed by an id no real group id can take. */
export const UNGROUPED_KEY = "";
