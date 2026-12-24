/**
 * The generated types mark an empty field as optional, but some views send it as `null`. Dropping
 * those fields at the edge keeps one meaning of "not there" in the screens.
 */
export function withoutNulls<T>(value: T): T {
  if (Array.isArray(value)) return value.map(withoutNulls) as T;
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entry]) => entry !== null)
      .map(([key, entry]) => [key, withoutNulls(entry)]),
  ) as T;
}
