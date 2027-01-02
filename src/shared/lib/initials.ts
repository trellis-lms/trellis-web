const AVATAR_LETTERS = 2;

/** The first letters of a name's first words, for an avatar. */
export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .filter(Boolean)
    .slice(0, AVATAR_LETTERS)
    .join("")
    .toLocaleUpperCase();
}
