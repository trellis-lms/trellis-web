import { randomId } from "@/shared/lib/id";

/** No characters that read alike (0 O, 1 l I): the password is often read out or retyped. */
const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const GENERATED_LENGTH = 16;

export function generateTemporaryPassword(): string {
  // Bytes past the last whole run of the alphabet are thrown away, so no character is favoured.
  const limit = 256 - (256 % ALPHABET.length);
  let password = "";
  while (password.length < GENERATED_LENGTH) {
    for (const pair of randomId().match(/../g) ?? []) {
      const byte = Number.parseInt(pair, 16);
      if (byte < limit && password.length < GENERATED_LENGTH) password += ALPHABET[byte % ALPHABET.length];
    }
  }
  return password;
}
