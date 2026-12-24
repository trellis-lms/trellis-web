"use client";

import { useId, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { DateInput } from "@astryxdesign/core/DateInput";
import { Selector } from "@astryxdesign/core/Selector";
import { useTranslations } from "next-intl";
import {
  AUDIT_ACTION_KEYS,
  AUDIT_AGGREGATE_KEYS,
  AUDIT_FILTER_ALL,
  AUDIT_TABS,
  SECURITY_ACTIONS,
  SECURITY_OUTCOMES,
} from "@/entities/audit/audit.constants";
import type { AuditSearch } from "@/entities/audit/audit.types";
import { isAuditSearchFiltered, parseSecurityOutcome } from "@/entities/audit/audit.utils";
import { PhoneFilterDialog } from "@/ui/filters/PhoneFilterDialog";
import { AuditActorFilter } from "./AuditActorFilter";
import { AuditTextFilter } from "./AuditTextFilter";
import { useAuditLabels } from "./useAuditLabels";

type ISODate = Parameters<NonNullable<Parameters<typeof DateInput>[0]["onChange"]>>[0];

export function AuditFilters({
  search,
  onChange,
  onClear,
}: {
  search: AuditSearch;
  onChange: (changes: Partial<AuditSearch>) => void;
  onClear: () => void;
}) {
  const t = useTranslations("adminAccess.auditLog");
  const { actionLabel, typeLabel } = useAuditLabels();
  const isSecurity = search.tab === AUDIT_TABS.SECURITY;
  const chosen = (value: string) => (value === AUDIT_FILTER_ALL ? undefined : value);

  /** A value from a shared link that this build does not know stays selected, under a neutral label. */
  const optionsOf = (
    all: string,
    values: readonly string[],
    selected: string | undefined,
    name: (value: string) => string,
  ) => [
    { value: AUDIT_FILTER_ALL, label: all },
    ...(selected && !values.includes(selected) ? [...values, selected] : values).map((value) => ({
      value,
      label: name(value),
    })),
  ];

  const technicalCount = [search.id, search.correlation, search.error].filter(Boolean).length;
  const technicalId = useId();
  const [isTechnicalOpen, setIsTechnicalOpen] = useState(technicalCount > 0);

  const isFiltered = isAuditSearchFiltered(search);
  // The person has a box of its own beside the button, so it is not counted as out of sight.
  const hiddenCount =
    [search.action, search.outcome, search.type, search.from, search.to].filter(Boolean).length +
    technicalCount;
  const choices = (isLabelHidden: boolean) => (
    <>
      <Selector
        label={t("filters.action")}
        isLabelHidden={isLabelHidden}
        size="sm"
        value={search.action ?? AUDIT_FILTER_ALL}
        options={optionsOf(
          t("filters.allActions"),
          Object.keys(isSecurity ? SECURITY_ACTIONS : AUDIT_ACTION_KEYS),
          search.action,
          (value) => actionLabel(value, search.tab),
        )}
        onChange={(value) => onChange({ action: chosen(value) })}
      />
      {isSecurity ? (
        <Selector
          label={t("filters.outcome")}
          isLabelHidden={isLabelHidden}
          size="sm"
          value={search.outcome ?? AUDIT_FILTER_ALL}
          options={[
            { value: AUDIT_FILTER_ALL, label: t("filters.allOutcomes") },
            ...Object.values(SECURITY_OUTCOMES).map((value) => ({ value, label: t(`outcomes.${value}`) })),
          ]}
          onChange={(value) => onChange({ outcome: parseSecurityOutcome(value) })}
        />
      ) : (
        <Selector
          label={t("filters.type")}
          isLabelHidden={isLabelHidden}
          size="sm"
          value={search.type ?? AUDIT_FILTER_ALL}
          options={optionsOf(
            t("filters.allTypes"),
            Object.keys(AUDIT_AGGREGATE_KEYS),
            search.type,
            typeLabel,
          )}
          onChange={(value) => onChange({ type: chosen(value) })}
        />
      )}
      <div className="w-full sm:w-44">
        <DateInput
          label={t("filters.from")}
          isLabelHidden={isLabelHidden}
          size="sm"
          hasClear
          placeholder={t("filters.from")}
          value={search.from as ISODate}
          max={search.to as ISODate}
          onChange={(from) => onChange({ from })}
        />
      </div>
      <div className="w-full sm:w-44">
        <DateInput
          label={t("filters.to")}
          isLabelHidden={isLabelHidden}
          size="sm"
          hasClear
          placeholder={t("filters.to")}
          value={search.to as ISODate}
          min={search.from as ISODate}
          onChange={(to) => onChange({ to })}
        />
      </div>
    </>
  );
  const technical = (
    <>
      {isSecurity ? (
        <AuditTextFilter
          label={t("detail.errorCode")}
          value={search.error}
          onApply={(error) => onChange({ error })}
        />
      ) : (
        <AuditTextFilter label={t("detail.targetId")} value={search.id} onApply={(id) => onChange({ id })} />
      )}
      <AuditTextFilter
        label={t("detail.correlationId")}
        value={search.correlation}
        onApply={(correlation) => onChange({ correlation })}
      />
    </>
  );

  return (
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <AuditActorFilter actor={search.actor} onChange={(actor) => onChange({ actor })} />
        <PhoneFilterDialog
          title={t("filters.title")}
          toggleLabel={t("filters.toggle", { count: hiddenCount })}
          clearLabel={t("filters.clear")}
          doneLabel={t("filters.done")}
          onClear={isFiltered ? onClear : undefined}
        >
          {choices(false)}
          {technical}
        </PhoneFilterDialog>
        <div className="hidden min-w-0 flex-wrap items-center gap-2 sm:flex">
          {choices(true)}
          <Button
            variant="ghost"
            size="sm"
            label={
              technicalCount
                ? t("filters.technicalActive", { count: technicalCount })
                : t("filters.technical")
            }
            aria-expanded={isTechnicalOpen}
            aria-controls={isTechnicalOpen ? technicalId : undefined}
            onClick={() => setIsTechnicalOpen(!isTechnicalOpen)}
          />
        </div>
        {isFiltered ? (
          <Button variant="ghost" size="sm" label={t("filters.clear")} onClick={onClear} />
        ) : null}
      </div>
      {isTechnicalOpen ? (
        <div id={technicalId} className="hidden flex-wrap gap-3 sm:flex">
          {technical}
        </div>
      ) : null}
    </div>
  );
}
