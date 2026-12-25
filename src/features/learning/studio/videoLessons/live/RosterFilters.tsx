"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { toRosterStatus, WIRE_ROSTER_STATUSES } from "@/entities/videoLessons/videoLessons.mappers";
import type { RosterCountsDto, RosterQuery } from "@/entities/videoLessons/videoLessons.types";
import { PhoneFilterDialog } from "@/ui/filters/PhoneFilterDialog";

const ALL = "all";

/** Search by name and one status; a phone keeps the search and puts the status behind one button. */
export function RosterFilters({
  query,
  counts,
  onChange,
}: {
  query: RosterQuery;
  /** How many students each status holds, shown beside it. */
  counts: RosterCountsDto;
  onChange: (query: RosterQuery) => void;
}) {
  const t = useTranslations("videoLessons.detail.rosterFilters"),
    tStatus = useTranslations("videoLessons.rosterStatus");
  const hasFilters = Boolean(query.q || query.status);
  const clear = () => onChange({});
  const status = (
    <Selector
      label={t("status")}
      value={query.status ?? ALL}
      options={[
        { value: ALL, label: t("all") },
        ...WIRE_ROSTER_STATUSES.map((value) => {
          const key = toRosterStatus(value);
          return { value, label: `${tStatus(key)} (${counts[key]})` };
        }),
      ]}
      onChange={(value) =>
        onChange({ ...query, status: WIRE_ROSTER_STATUSES.find((item) => item === value) })
      }
    />
  );
  return (
    <search className="flex flex-col gap-3" aria-label={t("title")}>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextInput
          label={t("search")}
          placeholder={t("searchHint")}
          value={query.q ?? ""}
          onChange={(q) => onChange({ ...query, q })}
          hasClear
        />
        <div className="hidden sm:block">{status}</div>
      </div>
      <div className="flex flex-wrap items-center gap-2 empty:hidden">
        <PhoneFilterDialog
          title={t("title")}
          toggleLabel={t("toggle", { count: query.status ? 1 : 0 })}
          clearLabel={t("clear")}
          doneLabel={t("done")}
          onClear={hasFilters ? clear : undefined}
        >
          {status}
        </PhoneFilterDialog>
        {hasFilters ? <Button size="sm" variant="ghost" label={t("clear")} onClick={clear} /> : null}
      </div>
    </search>
  );
}
