"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { PublicVideoFacets } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import {
  PUBLIC_VIDEO_CAPTIONS,
  PUBLIC_VIDEO_KINDS,
  PUBLIC_VIDEO_LENGTHS,
  PUBLIC_VIDEO_LEVELS,
  PUBLIC_VIDEO_TOPICS,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import { PhoneFilterDialog } from "@/ui/filters/PhoneFilterDialog";
import { PUBLIC_VIDEO_QUERY, type usePublicVideoFilters } from "./usePublicVideoFilters";
import { usePublicVideoLabels } from "./usePublicVideoLabels";

const ALL = "all";

/**
 * The spoken language first, as groups with their counts, then search. With `hasGroupFilters` the
 * sorted groups can be picked too. On a phone every choice sits in one dialog, the language on top.
 */
export function PublicVideoFilterBar({
  filters,
  facets,
  hasGroupFilters = false,
}: {
  filters: ReturnType<typeof usePublicVideoFilters>;
  facets: PublicVideoFacets | undefined;
  hasGroupFilters?: boolean;
}) {
  const t = useTranslations("publicVideos"),
    labels = usePublicVideoLabels();
  const { query, setFilter, activeCount } = filters;
  const languages = [...(facets?.language ?? [])].toSorted((left, right) => right.count - left.count);
  const everyLanguage = languages.reduce((sum, group) => sum + group.count, 0);
  // The chosen language stays listed when the search matches nothing in it.
  if (query.language && !languages.some((group) => group.value === query.language))
    languages.push({ value: query.language, count: 0 });
  const option = (label: string, count: number) => t("option", { label, count });
  const chosen = (value: string) => (value === ALL ? undefined : value);

  const groupFields = [
    { name: PUBLIC_VIDEO_QUERY.KIND, values: PUBLIC_VIDEO_KINDS, label: labels.kind },
    { name: PUBLIC_VIDEO_QUERY.TOPIC, values: PUBLIC_VIDEO_TOPICS, label: labels.topic },
    { name: PUBLIC_VIDEO_QUERY.LEVEL, values: PUBLIC_VIDEO_LEVELS, label: (value: string) => value },
    { name: PUBLIC_VIDEO_QUERY.LENGTH, values: PUBLIC_VIDEO_LENGTHS, label: labels.length },
    { name: PUBLIC_VIDEO_QUERY.CAPTIONS, values: PUBLIC_VIDEO_CAPTIONS, label: labels.captions },
  ] as const;

  const groupInputs = hasGroupFilters
    ? groupFields.map(({ name, values, label }) => {
        const counts = new Map((facets?.[name] ?? []).map((facet) => [facet.value, facet.count]));
        const selected = query[name];
        // Each label function is only ever given the values of its own list.
        const labelOf = label as (value: string) => string;
        return (
          <Selector
            key={name}
            label={t(`filters.${name}`)}
            value={selected ?? ALL}
            onChange={(value) => setFilter(name, chosen(value))}
            options={[
              { value: ALL, label: t("all") },
              ...Object.values<string>(values)
                .filter((value) => counts.has(value) || value === selected)
                .map((value) => ({ value, label: option(labelOf(value), counts.get(value) ?? 0) })),
            ]}
          />
        );
      })
    : null;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div role="group" aria-label={t("filters.language")} className="hidden flex-wrap gap-2 sm:flex">
        {[{ value: undefined, count: everyLanguage }, ...languages].map((group) => (
          <Button
            key={group.value ?? ALL}
            size="sm"
            variant={query.language === group.value ? "primary" : "secondary"}
            aria-pressed={query.language === group.value}
            label={option(group.value ? labels.language(group.value) : t("allLanguages"), group.count)}
            onClick={() => setFilter(PUBLIC_VIDEO_QUERY.LANGUAGE, group.value)}
          />
        ))}
      </div>
      <div className="max-w-md min-w-0">
        <TextInput
          type="search"
          label={t("search")}
          placeholder={t("searchPlaceholder")}
          value={filters.search}
          onChange={filters.setSearch}
          autoComplete="off"
          width="100%"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:hidden">
        <PhoneFilterDialog
          title={t("filterTitle")}
          toggleLabel={t("filterToggle", { count: activeCount })}
          clearLabel={t("clearFilters")}
          doneLabel={t("filterDone")}
          onClear={filters.isFiltered ? filters.clear : undefined}
        >
          <Selector
            label={t("filters.language")}
            value={query.language ?? ALL}
            onChange={(value) => setFilter(PUBLIC_VIDEO_QUERY.LANGUAGE, chosen(value))}
            options={[
              { value: ALL, label: option(t("allLanguages"), everyLanguage) },
              ...languages.map((group) => ({
                value: group.value,
                label: option(labels.language(group.value), group.count),
              })),
            ]}
          />
          {groupInputs}
        </PhoneFilterDialog>
        <Badge variant="info" label={query.language ? labels.language(query.language) : t("allLanguages")} />
      </div>
      {groupInputs ? (
        <div className="hidden gap-3 sm:grid sm:grid-cols-3 xl:grid-cols-5">{groupInputs}</div>
      ) : null}
      {filters.isFiltered ? (
        <span className="hidden self-start sm:block">
          <Button variant="ghost" size="sm" label={t("clearFilters")} onClick={filters.clear} />
        </span>
      ) : null}
    </div>
  );
}
