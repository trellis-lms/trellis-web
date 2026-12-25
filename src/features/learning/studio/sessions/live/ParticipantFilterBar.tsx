"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  PAPER_STATUS,
  PARTICIPANT_ENTRIES,
  PARTICIPANT_STATUS,
} from "@/entities/examRounds/examRounds.constants";
import type { RoundView } from "@/entities/examRounds/examRounds.types";
import { PhoneFilterDialog } from "@/ui/filters/PhoneFilterDialog";
import { PARTICIPANT_QUERY as Q, type useParticipantFilters } from "./useParticipantFilters";

const ALL = "all";
const orAll = (value: string) => (value === ALL ? undefined : value);
const { LINK } = PARTICIPANT_ENTRIES;

/** Search, class, progress and marking in one row; a phone keeps the search and one filter button. */
export function ParticipantFilterBar({
  classes,
  isLinkOnly,
  filters,
  write,
  clear,
}: {
  classes: RoundView["classes"];
  /** Everyone came through the link, so there is no source to tell apart. */
  isLinkOnly: boolean;
} & ReturnType<typeof useParticipantFilters>) {
  const t = useTranslations("examRounds.participants");
  const hiddenCount = [filters.classId ?? filters.entry, filters.status, filters.paper].filter(
    Boolean,
  ).length;
  const hasFilters = hiddenCount > 0 || Boolean(filters.q);
  /** People of the classes are found by class; those who came by the link sit in none of them. */
  const pickSource = (value: string) =>
    write({
      [Q.ENTRY]: value === LINK ? LINK : undefined,
      [Q.CLASS]: value === LINK ? undefined : orAll(value),
    });
  const fields = (
    <>
      {isLinkOnly ? null : (
        <Selector
          label={t("filters.source")}
          value={filters.entry ?? filters.classId ?? ALL}
          options={[
            { value: ALL, label: t("filters.allSources") },
            ...classes.map(({ id, name }) => ({ value: id, label: name })),
            { value: LINK, label: t("viaLink") },
          ]}
          onChange={pickSource}
        />
      )}
      <Selector
        label={t("filters.status")}
        value={filters.status ?? ALL}
        options={[
          { value: ALL, label: t("filters.allStatuses") },
          ...Object.values(PARTICIPANT_STATUS).map((value) => ({ value, label: t(`status.${value}`) })),
        ]}
        onChange={(value) => write({ [Q.STATUS]: orAll(value) })}
      />
      <Selector
        label={t("filters.paper")}
        value={filters.paper ?? ALL}
        options={[
          { value: ALL, label: t("filters.allPapers") },
          ...Object.values(PAPER_STATUS).map((value) => ({ value, label: t(`paper.${value}`) })),
        ]}
        onChange={(value) => write({ [Q.PAPER]: orAll(value) })}
      />
    </>
  );
  return (
    <search className="flex flex-col gap-3" aria-label={t("filters.label")}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <TextInput
          label={t("filters.search")}
          placeholder={t("filters.searchHint")}
          value={filters.q ?? ""}
          onChange={(value) => write({ [Q.SEARCH]: value })}
          hasClear
        />
        <div className="hidden sm:contents">{fields}</div>
      </div>
      <div className="flex flex-wrap items-center gap-2 empty:hidden">
        <PhoneFilterDialog
          title={t("filters.title")}
          toggleLabel={t("filters.toggle", { count: hiddenCount })}
          clearLabel={t("filters.clear")}
          doneLabel={t("filters.done")}
          onClear={hasFilters ? clear : undefined}
        >
          {fields}
        </PhoneFilterDialog>
        {hasFilters ? <Button size="sm" variant="ghost" label={t("filters.clear")} onClick={clear} /> : null}
      </div>
    </search>
  );
}
