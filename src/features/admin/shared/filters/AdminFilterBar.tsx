"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { DateRangeInput } from "@astryxdesign/core/DateRangeInput";
import { Selector } from "@astryxdesign/core/Selector";
import { PhoneFilterDialog } from "@/ui/filters/PhoneFilterDialog";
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
 * The filters a list declares, with one way to clear them all. On a phone they open in a
 * dialog behind one "Filters (n)" button so the rows stay on the first screen; from `sm` up they are always shown.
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
  const activeCount = fields.filter((field) => isFilterActive(values[field.key])).length;
  const isFiltered = activeCount > 0;
  const inputs = (
    <>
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
    </>
  );
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 sm:hidden">
        <PhoneFilterDialog
          title={t("filterTitle")}
          toggleLabel={t("filterToggle", { count: activeCount })}
          clearLabel={t("clearFilters")}
          doneLabel={t("filterDone")}
          onClear={isFiltered ? onClear : undefined}
        >
          {inputs}
        </PhoneFilterDialog>
        {isFiltered ? <Button variant="ghost" size="sm" label={t("clearFilters")} onClick={onClear} /> : null}
      </div>
      <div className="hidden gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-4">{inputs}</div>
      {isFiltered ? (
        <span className="hidden self-start sm:block">
          <Button variant="ghost" size="sm" label={t("clearFilters")} onClick={onClear} />
        </span>
      ) : null}
    </div>
  );
}
