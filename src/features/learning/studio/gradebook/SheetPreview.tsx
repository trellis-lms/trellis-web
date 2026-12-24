"use client";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import type { Sheet, SheetCell } from "@/shared/lib/xlsx";

/** The column names and the first lines of the file, as they will look. */
export function SheetPreview({ sheet, shownRows, note }: { sheet: Sheet; shownRows: number; note: string }) {
  const t = useTranslations("gradebook"),
    locale = useLocale() as Locale;
  const table = sheet.rows.slice(sheet.frozenRows - 1);
  const show = ({ value }: SheetCell) => {
    if (value instanceof Date) return formatDateTime(value.toISOString(), locale);
    return typeof value === "number" ? formatNumber(value, locale) : value;
  };
  return (
    <figure className="min-w-0 space-y-2">
      <div className="overflow-x-auto rounded-control border border-border">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">{t("dialog.preview")}</caption>
          <thead className="bg-info-subtle">
            <tr>
              {table[0]?.map((cell, i) => (
                <th
                  key={i}
                  scope="col"
                  className="border-r border-border px-2 py-2 font-semibold whitespace-nowrap last:border-r-0"
                >
                  {show(cell)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.slice(1, 1 + shownRows).map((cells, row) => (
              <tr key={row} className="border-t border-border">
                {cells.map((cell, i) => (
                  <td
                    key={i}
                    className="border-r border-border px-2 py-2 whitespace-nowrap tabular-nums last:border-r-0"
                  >
                    {show(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="text-xs text-fg-muted">{note}</figcaption>
    </figure>
  );
}
