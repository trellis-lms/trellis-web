/**
 * How two short answers are compared, the same as on the server: composed characters, every run of
 * white space one space, trimmed, lower case. Accents and punctuation count.
 */
export const normalizeShortAnswer = (value: string) =>
  value.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
