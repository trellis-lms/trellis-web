"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import type { PublicVideoFacets } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import {
  PUBLIC_VIDEO_CAPTIONS,
  PUBLIC_VIDEO_KINDS,
  PUBLIC_VIDEO_LENGTHS,
  PUBLIC_VIDEO_LEVELS,
  PUBLIC_VIDEO_SORTS,
  PUBLIC_VIDEO_TOPICS,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import { languagesOf } from "@/features/learning/shared/publicVideos/publicVideoLanguages";
import {
  PUBLIC_VIDEO_QUERY,
  type PublicVideoFilterName,
  type usePublicVideoFilters,
} from "@/features/learning/shared/publicVideos/usePublicVideoFilters";
import { usePublicVideoLabels } from "@/features/learning/shared/publicVideos/usePublicVideoLabels";
import { FILTER_DIALOG_FROM, FilterDialog } from "@/ui/filters/FilterDialog";
import { X } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

const ALL = "all";
const DIALOG_WIDTH = 560;
/** Every option reads as a chip before it is picked, in the toolbar and in the dialog alike. */
const CHIP_CLASSES = {
  base: "rounded-full border px-3 py-1",
  idle: "border-border hover:bg-surface-hover",
  pressed: "border-transparent bg-info-subtle font-medium text-fg-brand",
} as const;

const chipClasses = (isPressed: boolean) =>
  cn(CHIP_CLASSES.base, isPressed ? CHIP_CLASSES.pressed : CHIP_CLASSES.idle);

/** The groups of the dialog, each with the values the backend knows. */
const GROUPS = [
  { name: PUBLIC_VIDEO_QUERY.KIND, values: Object.values<string>(PUBLIC_VIDEO_KINDS) },
  { name: PUBLIC_VIDEO_QUERY.TOPIC, values: Object.values<string>(PUBLIC_VIDEO_TOPICS) },
  { name: PUBLIC_VIDEO_QUERY.LEVEL, values: Object.values<string>(PUBLIC_VIDEO_LEVELS) },
  { name: PUBLIC_VIDEO_QUERY.LENGTH, values: Object.values<string>(PUBLIC_VIDEO_LENGTHS) },
  { name: PUBLIC_VIDEO_QUERY.CAPTIONS, values: Object.values<string>(PUBLIC_VIDEO_CAPTIONS) },
] as const;

type Filters = ReturnType<typeof usePublicVideoFilters>;

/** The words for one value of one filter. */
function useValueLabel() {
  const labels = usePublicVideoLabels();
  // Each label function is only ever given the values of its own group.
  const byName: Record<PublicVideoFilterName, (value: string) => string> = {
    language: labels.language,
    kind: labels.kind as (value: string) => string,
    topic: labels.topic as (value: string) => string,
    level: (value) => value,
    length: labels.length as (value: string) => string,
    captionKind: labels.captions as (value: string) => string,
  };
  return (name: PublicVideoFilterName, value: string) => byName[name](value);
}

/** The language chips, the other filters behind one button, the order, then what is switched on. */
export function LibraryFilters({
  filters,
  facets,
  total,
}: {
  filters: Filters;
  facets: PublicVideoFacets | undefined;
  /** Videos the search and filters list; absent until the server has said. */
  total: number | undefined;
}) {
  const t = useTranslations("publicVideos"),
    valueLabel = useValueLabel();
  const { query, setFilter, activeCount } = filters;
  const { languages, total: everyLanguage } = languagesOf(facets, query.language);
  const active = [PUBLIC_VIDEO_QUERY.LANGUAGE, ...GROUPS.map((group) => group.name)].flatMap((name) => {
    const value = query[name];
    return value ? [{ name, label: valueLabel(name, value) }] : [];
  });

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label={t("filters.language")}
          className="-mx-1 flex min-w-0 flex-1 basis-full gap-2 overflow-x-auto p-1 sm:basis-0"
        >
          {[{ value: undefined, count: everyLanguage }, ...languages].map((group) => {
            const isPressed = query.language === group.value;
            return (
              <ToggleButton
                key={group.value ?? ALL}
                size="sm"
                className={cn("shrink-0", chipClasses(isPressed))}
                isPressed={isPressed}
                label={t("option", {
                  label: group.value
                    ? valueLabel(PUBLIC_VIDEO_QUERY.LANGUAGE, group.value)
                    : t("allLanguages"),
                  count: group.count,
                })}
                onPressedChange={() => setFilter(PUBLIC_VIDEO_QUERY.LANGUAGE, group.value)}
              />
            );
          })}
        </div>
        <FilterDialog
          showFrom={FILTER_DIALOG_FROM.ALWAYS}
          width={DIALOG_WIDTH}
          title={t("filterTitle")}
          toggleLabel={activeCount ? t("filtersButtonCount", { count: activeCount }) : t("filtersButton")}
          clearLabel={t("clearFilters")}
          doneLabel={total === undefined ? t("filterDone") : t("showResults", { count: total })}
          onClear={filters.isFiltered ? filters.clear : undefined}
        >
          {GROUPS.map(({ name, values }) => {
            const counts = new Map((facets?.[name] ?? []).map((facet) => [facet.value, facet.count]));
            const selected = query[name];
            const offered = values.filter((value) => counts.has(value) || value === selected);
            if (!offered.length) return null;
            return (
              <fieldset key={name} className="flex min-w-0 flex-col gap-2">
                <legend className="mb-2 text-sm font-medium text-fg">{t(`filters.${name}`)}</legend>
                <div className="flex flex-wrap gap-2">
                  {offered.map((value) => (
                    <ToggleButton
                      key={value}
                      size="sm"
                      className={chipClasses(selected === value)}
                      isPressed={selected === value}
                      label={t("option", { label: valueLabel(name, value), count: counts.get(value) ?? 0 })}
                      onPressedChange={(isPressed) => setFilter(name, isPressed ? value : undefined)}
                    />
                  ))}
                </div>
              </fieldset>
            );
          })}
        </FilterDialog>
        <div className="w-44 shrink-0">
          <Selector
            size="sm"
            label={t("sort.label")}
            isLabelHidden
            value={query.sort ?? PUBLIC_VIDEO_SORTS.POPULAR}
            onChange={filters.setSort}
            options={Object.values(PUBLIC_VIDEO_SORTS).map((value) => ({
              value,
              label: t(`sort.${value}`),
            }))}
          />
        </div>
      </div>
      {active.length ? (
        <div className="flex flex-wrap items-center gap-2">
          <ul aria-label={t("activeFilters")} className="contents">
            {active.map((filter) => (
              <li
                key={filter.name}
                className="flex items-center gap-1 rounded-full bg-surface-sunken py-1 pr-1 pl-3 text-sm text-fg"
              >
                {filter.label}
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  icon={<Icon icon={X} size="xsm" />}
                  label={t("removeFilter", { name: filter.label })}
                  onClick={() => setFilter(filter.name, undefined)}
                />
              </li>
            ))}
          </ul>
          <Button variant="ghost" size="sm" label={t("clearFilters")} onClick={filters.clear} />
        </div>
      ) : null}
    </div>
  );
}
