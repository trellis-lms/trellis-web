import type { PublicVideoFacets } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";

/**
 * The spoken languages, most videos first, and how many videos there are in every language. A video
 * with no known spoken language is in no language group, so the total is read from the topic counts:
 * every video is in exactly one of them, the ones without a topic included.
 */
export function languagesOf(facets: PublicVideoFacets | undefined, chosen: string | undefined) {
  const languages = [...(facets?.language ?? [])].toSorted((left, right) => right.count - left.count);
  const total = (facets?.topic ?? []).reduce((sum, group) => sum + group.count, 0);
  // The chosen language stays listed when the search matches nothing in it.
  if (chosen && !languages.some((group) => group.value === chosen))
    languages.push({ value: chosen, count: 0 });
  return { languages, total };
}
