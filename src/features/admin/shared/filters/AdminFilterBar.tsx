"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { DateRangeInput } from "@astryxdesign/core/DateRangeInput";
import { Selector } from "@astryxdesign/core/Selector";
import { SlidersHorizontal } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import {
  ADMIN_FILTER_KINDS,
  filterOptions,
  isFilterActive,
  type AdminFilterField,
  type AdminFilterValue,
  type AdminFilterValues,
} from "./adminFilters";

/**
 * The filters a list declares, with one way to clear them all. On a phone they sit behind one
 * "Filters (n)" button so the rows stay on the first screen; from `sm` up they are always shown.
 */
export function AdminFilterBar<T>({
  fields,
  rows,
  values,
  onChange,
  onClear,
}: {
  fields: readonly AdminFilterField<T>[];
  /** The rows before filtering, so a select offers every value the list has. */
  rows: readonly T[];
  values: AdminFilterValues;
  onChange: (key: string, value: AdminFilterValue) => void;
  onClear: () => void;
}) {
  const t = useTranslations("adminAccess.workspace");
  const [isOpen, setIsOpen] = useState(false);
  const activeCount = fields.filter((field) => isFilterActive(values[field.key])).length;
  const isFiltered = activeCount > 0;
  return (
    <div className="flex flex-col gap-2">
      <span className="self-start sm:hidden">
        <Button
          variant="secondary"
          size="sm"
          icon={<SlidersHorizontal />}
          label={t("filterToggle", { count: activeCount })}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        />
      </span>
      <div className={cn("gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-4", isOpen ? "grid" : "hidden")}>
        {fields.map((field) => {
          const value = values[field.key];
          return field.kind === ADMIN_FILTER_KINDS.SELECT ? (
            <Selector
              key={field.key}
              label={field.label}
              value={typeof value === "string" ? value : FILTER_ALL}
              options={[{ value: FILTER_ALL, label: t("all") }, ...filterOptions(field, rows)]}
              onChange={(next) => onChange(field.key, next)}
            />
          ) : (
            <DateRangeInput
              key={field.key}
              label={field.label}
              value={value && typeof value !== "string" ? value : null}
              onChange={(next) => onChange(field.key, next)}
            />
          );
        })}
      </div>
      {isFiltered ? (
        <span className="self-start">
          <Button variant="ghost" size="sm" label={t("clearFilters")} onClick={onClear} />
        </span>
      ) : null}
    </div>
  );
}
