"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { DateRangeInput } from "@astryxdesign/core/DateRangeInput";
import { Selector } from "@astryxdesign/core/Selector";
import { FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import {
  ADMIN_FILTER_KINDS,
  filterOptions,
  isFilterActive,
  type AdminFilterField,
  type AdminFilterValue,
  type AdminFilterValues,
} from "./adminFilters";

/** The filters a list declares, in one row that wraps on a phone, with one way to clear them all. */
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
  const isFiltered = fields.some((field) => isFilterActive(values[field.key]));
  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
