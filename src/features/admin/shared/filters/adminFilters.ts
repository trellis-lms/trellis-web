import type { DateRange } from "@astryxdesign/core/DateRangeInput";
import { FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import type { IsoDateTime } from "@/shared/types/api.types";
import { dayKey } from "@/shared/lib/format";

export const ADMIN_FILTER_KINDS = { SELECT: "select", DATE_RANGE: "dateRange" } as const;

export type AdminFilterOption = { value: string; label: string };

/**
 * One filter a list declares. A select without `options` offers the values present in the rows, so
 * a list never shows a choice that matches nothing.
 */
export type AdminFilterField<T> =
  | {
      kind: typeof ADMIN_FILTER_KINDS.SELECT;
      key: string;
      label: string;
      value: (row: T) => string;
      options?: readonly AdminFilterOption[];
      optionLabel?: (value: string) => string;
    }
  | {
      kind: typeof ADMIN_FILTER_KINDS.DATE_RANGE;
      key: string;
      label: string;
      value: (row: T) => IsoDateTime;
    };

export type AdminFilterValue = string | DateRange | null;
export type AdminFilterValues = Readonly<Record<string, AdminFilterValue>>;

export function isFilterActive(value: AdminFilterValue | undefined): boolean {
  return value !== undefined && value !== null && value !== FILTER_ALL;
}

/** The rows every active filter accepts. Days are compared in the app's time zone, ends included. */
export function applyAdminFilters<T>(
  rows: readonly T[],
  fields: readonly AdminFilterField<T>[],
  values: AdminFilterValues,
): T[] {
  return rows.filter((row) =>
    fields.every((field) => {
      const value = values[field.key];
      if (!isFilterActive(value) || value === undefined || value === null) return true;
      if (field.kind === ADMIN_FILTER_KINDS.SELECT) return field.value(row) === value;
      if (typeof value === "string") return true;
      const day = dayKey(field.value(row));
      return day >= value.start && day <= value.end;
    }),
  );
}

/** The choices of a select: its own list, or the distinct values of the rows by label. */
export function filterOptions<T>(
  field: Extract<AdminFilterField<T>, { kind: typeof ADMIN_FILTER_KINDS.SELECT }>,
  rows: readonly T[],
): readonly AdminFilterOption[] {
  if (field.options) return field.options;
  return [...new Set(rows.map(field.value))]
    .map((value) => ({ value, label: field.optionLabel?.(value) ?? value }))
    .sort((left, right) => left.label.localeCompare(right.label));
}
