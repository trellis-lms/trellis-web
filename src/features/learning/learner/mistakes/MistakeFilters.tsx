"use client";

import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { MISTAKE_SORTS } from "@/entities/learning/mistakes/mistakes.constants";
import { useMistakeOrigins } from "@/entities/learning/mistakes/mistakes.queries";
import type { MistakeOrigin } from "@/entities/learning/mistakes/mistakes.types";
import { PhoneFilterDialog } from "@/ui/filters/PhoneFilterDialog";
import { ALL, type useMistakeFilters } from "./useMistakeFilters";

const SORTS = Object.values(MISTAKE_SORTS);

type Props = {
  filters: ReturnType<typeof useMistakeFilters>;
  /** The chosen place as the page knows it, for one older than the list offers. */
  chosen: MistakeOrigin | undefined;
};

/** Search stays on screen; on a phone the place and the order wait in one dialog. */
export function MistakeFilters({ filters, chosen }: Props) {
  const t = useTranslations("mistakes.filters"),
    tSorts = useTranslations("mistakes.sorts");
  const { query } = filters;
  const origins = useMistakeOrigins(query.source).data ?? [];
  const options = origins.map(({ key, title }) => ({ value: key, label: title }));
  if (query.origin && !options.some((option) => option.value === query.origin))
    options.push({ value: query.origin, label: chosen?.title ?? t("chosenOrigin") });
  const activeCount = (query.origin ? 1 : 0) + (query.sort === MISTAKE_SORTS.RECENT ? 0 : 1);
  const fields = (
    <>
      <div className="min-w-0">
        <Selector
          label={t("origin")}
          value={query.origin || ALL}
          onChange={(value) => filters.setOrigin(value === ALL ? "" : value)}
          options={[{ value: ALL, label: t("allOrigins") }, ...options]}
        />
      </div>
      <div className="min-w-0">
        <Selector
          label={t("sort")}
          value={query.sort}
          onChange={(value) => filters.setSort(SORTS.find((item) => item === value) ?? MISTAKE_SORTS.RECENT)}
          options={SORTS.map((item) => ({ value: item, label: tSorts(item) }))}
        />
      </div>
    </>
  );
  return (
    <div className="flex min-w-0 flex-col gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-4">
      <div className="min-w-0 sm:col-span-2">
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
      <div className="hidden sm:contents">{fields}</div>
      <PhoneFilterDialog
        title={t("title")}
        toggleLabel={t("toggle", { count: activeCount })}
        clearLabel={t("clear")}
        doneLabel={t("done")}
        onClear={filters.isNarrowed ? filters.clear : undefined}
      >
        {fields}
      </PhoneFilterDialog>
    </div>
  );
}
