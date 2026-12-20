import {
  INVITE_CODE_ALPHABET as ALPHABET,
  INVITE_CODE_GROUP,
  INVITE_CODE_LCG as LCG,
  INVITE_CODE_LENGTH,
  INVITE_CODE_SEPARATOR,
} from "./teachingGroups.constants";

const NOT_CODE_CHARACTERS = /[^A-Z0-9]/g;

/** The stored form: upper case, no separator, so a typed "k7q-4mp " matches "K7Q4MP". */
export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(NOT_CODE_CHARACTERS, "");
}

/** The shown form, grouped for reading aloud: `K7Q-4MP`. */
export function formatInviteCode(code: string): string {
  return code.length === INVITE_CODE_LENGTH
    ? `${code.slice(0, INVITE_CODE_GROUP)}${INVITE_CODE_SEPARATOR}${code.slice(INVITE_CODE_GROUP)}`
    : code;
}

/**
 * Deterministic for the mock: the n-th code is always the same, so a reset reproduces the story.
 * `taken` holds stored codes; a collision advances the sequence until the code is free.
 */
export function nextInviteCode(seed: number, taken: ReadonlySet<string>): string {
  let state = seed;
  for (;;) {
    let code = "";
    for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
      state = ((Math.imul(state, LCG.MULTIPLIER) + LCG.INCREMENT) % LCG.MODULUS) >>> 0;
      code += ALPHABET.charAt(Math.floor((state / LCG.MODULUS) * ALPHABET.length));
    }
    if (!taken.has(code)) return code;
  }
}
