import type { Mistake, MistakeGroup } from "./mistakes.types";

/**
 * A page's entries by place, in the order the server sent them: by the latest place, or by
 * `originKey` when the list is narrowed to it.
 */
export function groupMistakes(entries: readonly Mistake[], originKey?: string): MistakeGroup[] {
  const groups = new Map<string, MistakeGroup>();
  for (const entry of entries) {
    const origin = entry.origins.find((item) => item.key === originKey) ?? entry.origins[0];
    if (!origin) continue;
    const group = groups.get(origin.key);
    if (group) group.entries.push(entry);
    else groups.set(origin.key, { origin, entries: [entry] });
  }
  return [...groups.values()];
}
