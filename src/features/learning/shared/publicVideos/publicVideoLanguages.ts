import type { PublicVideoFacets } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";

/** The spoken languages, most videos first, and how many videos they hold together. */
export function languagesOf(facets: PublicVideoFacets | undefined, chosen: string | undefined) {
  const languages = [...(facets?.language ?? [])].toSorted((left, right) => right.count - left.count);
  const total = languages.reduce((sum, group) => sum + group.count, 0);
  // The chosen language stays listed when the search matches nothing in it.
  if (chosen && !languages.some((group) => group.value === chosen))
    languages.push({ value: chosen, count: 0 });
  return { languages, total };
}
