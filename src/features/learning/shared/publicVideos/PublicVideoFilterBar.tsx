"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { PublicVideoFacets } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import { FilterDialog } from "@/ui/filters/FilterDialog";
import { languagesOf } from "./publicVideoLanguages";
import { PUBLIC_VIDEO_QUERY, type usePublicVideoFilters } from "./usePublicVideoFilters";
import { usePublicVideoLabels } from "./usePublicVideoLabels";

const ALL = "all";

/**
 * The moderation list's narrowing: the spoken language first, as groups with their counts, then
 * search. On a phone the language sits in a dialog.
 */
export function PublicVideoFilterBar({
  filters,
  facets,
}: {
  filters: ReturnType<typeof usePublicVideoFilters>;
  facets: PublicVideoFacets | undefined;
}) {
  const t = useTranslations("publicVideos"),
    labels = usePublicVideoLabels();
  const { query, setFilter, activeCount } = filters;
  const { languages, total } = languagesOf(facets, query.language);
  const option = (label: string, count: number) => t("option", { label, count });

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div role="group" aria-label={t("filters.language")} className="hidden flex-wrap gap-2 sm:flex">
        {[{ value: undefined, count: total }, ...languages].map((group) => (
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
        <FilterDialog
          title={t("filterTitle")}
          toggleLabel={t("filterToggle", { count: activeCount })}
          clearLabel={t("clearFilters")}
          doneLabel={t("filterDone")}
          onClear={filters.isFiltered ? filters.clear : undefined}
        >
          <Selector
            label={t("filters.language")}
            value={query.language ?? ALL}
            onChange={(value) => setFilter(PUBLIC_VIDEO_QUERY.LANGUAGE, value === ALL ? undefined : value)}
            options={[
              { value: ALL, label: option(t("allLanguages"), total) },
              ...languages.map((group) => ({
                value: group.value,
                label: option(labels.language(group.value), group.count),
              })),
            ]}
          />
        </FilterDialog>
        <Badge variant="info" label={query.language ? labels.language(query.language) : t("allLanguages")} />
      </div>
      {filters.isFiltered ? (
        <span className="hidden self-start sm:block">
          <Button variant="ghost" size="sm" label={t("clearFilters")} onClick={filters.clear} />
        </span>
      ) : null}
    </div>
  );
}
