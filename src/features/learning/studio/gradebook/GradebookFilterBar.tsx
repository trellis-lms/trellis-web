"use client";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { DateRangeInput, type DateRange } from "@astryxdesign/core/DateRangeInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  GRADEBOOK_QUERY as Q,
  GRADEBOOK_SCALE,
  GRADEBOOK_STATUS,
} from "@/entities/instructor/gradebook/gradebook.constants";
import type { GradebookFilters } from "@/entities/instructor/gradebook/gradebook.types";
import { SlidersHorizontal } from "@/ui/icons/lucide";
import { PhoneFilterDialog } from "@/ui/filters/PhoneFilterDialog";
import type { useGradebookFilters } from "./useGradebookFilters";

export type GradebookChoice = { value: string; label: string };
/** `classKeys` are the classes an exam was given to. */
export type GradebookExamChoice = GradebookChoice & { classKeys: readonly string[] };

const ALL = "all";
const SCORE_STEP = 0.5;
const orAll = (value: string) => (value === ALL ? undefined : value);

/** Student, class and exam in one row; status, score and date open under it. A phone keeps the search only. */
export function GradebookFilterBar({
  classes,
  exams,
  filters,
  write,
  clear,
}: {
  classes: readonly GradebookChoice[];
  exams: readonly GradebookExamChoice[];
  filters: GradebookFilters;
} & Pick<ReturnType<typeof useGradebookFilters>, "write" | "clear">) {
  const t = useTranslations("gradebook"),
    panelId = useId(),
    isClassesOpen = useIsAreaOpen(AREA_SWITCHES.CLASSES);
  const advancedCount = [filters.status, filters.min ?? filters.max, filters.from ?? filters.to].filter(
    (value) => value !== undefined,
  ).length;
  const [isOpen, setIsOpen] = useState(advancedCount > 0);
  // Student search stays beside the button on a phone; everything else is behind it.
  const hiddenCount = advancedCount + [filters.classKey, filters.roundId].filter(Boolean).length;
  const hasFilters = advancedCount > 0 || Boolean(filters.q || filters.classKey || filters.roundId);
  // An exam of another class would always give an empty list.
  const isOfClass = (exam: GradebookExamChoice, classKey: string | undefined) =>
    !classKey || exam.classKeys.includes(classKey);
  const pickClass = (value: string) => {
    const classKey = orAll(value);
    const chosen = exams.find((exam) => exam.value === filters.roundId);
    const keepsExam = !chosen || isOfClass(chosen, classKey);
    write({ [Q.CLASS]: classKey, ...(keepsExam ? {} : { [Q.EXAM]: undefined }) });
  };
  const basic = (
    <>
      {isClassesOpen ? (
        <Selector
          label={t("filters.class")}
          value={filters.classKey ?? ALL}
          options={[{ value: ALL, label: t("filters.allClasses") }, ...classes]}
          onChange={pickClass}
        />
      ) : null}
      <Selector
        label={t("filters.exam")}
        value={filters.roundId ?? ALL}
        options={[
          { value: ALL, label: t("filters.allExams") },
          ...exams
            .filter((exam) => isOfClass(exam, filters.classKey))
            .map(({ value, label }) => ({ value, label })),
        ]}
        onChange={(value) => write({ [Q.EXAM]: orAll(value) })}
      />
    </>
  );
  const advanced = (
    <>
      <Selector
        label={t("filters.status")}
        value={filters.status ?? ALL}
        options={[
          { value: ALL, label: t("filters.allStatuses") },
          ...Object.values(GRADEBOOK_STATUS).map((value) => ({ value, label: t(`status.${value}`) })),
        ]}
        onChange={(value) => write({ [Q.STATUS]: orAll(value) })}
      />
      <div className="grid min-w-0 grid-cols-2 gap-2">
        {([Q.MIN, Q.MAX] as const).map((name) => (
          <NumberInput
            key={name}
            label={t(`filters.${name}`)}
            value={filters[name] ?? null}
            min={0}
            max={GRADEBOOK_SCALE}
            step={SCORE_STEP}
            hasClear
            onChange={(value: number | null) => write({ [name]: value === null ? undefined : String(value) })}
          />
        ))}
      </div>
      <DateRangeInput
        label={t("filters.dates")}
        placeholder={t("filters.datesHint")}
        value={filters.from && filters.to ? ({ start: filters.from, end: filters.to } as DateRange) : null}
        onChange={(range) => write({ [Q.FROM]: range?.start, [Q.TO]: range?.end })}
      />
    </>
  );
  const rangeError =
    filters.min !== undefined && filters.max !== undefined && filters.min > filters.max ? (
      <p role="alert" className="text-sm text-danger">
        {t("filters.rangeError")}
      </p>
    ) : null;
  return (
    <search
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4"
      aria-label={t("filters.label")}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.4fr)]">
        <span className="min-w-0 sm:col-span-2 lg:col-span-1">
          <TextInput
            label={t("filters.search")}
            placeholder={t("filters.searchHint")}
            value={filters.q ?? ""}
            onChange={(value) => write({ [Q.SEARCH]: value })}
            hasClear
          />
        </span>
        <div className="hidden sm:contents">{basic}</div>
      </div>
      {isOpen ? (
        <div
          id={panelId}
          className="hidden gap-3 border-t border-border pt-3 sm:grid sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.4fr)]"
        >
          {advanced}
        </div>
      ) : null}
      {rangeError}
      <div className="flex flex-wrap items-center gap-2">
        <PhoneFilterDialog
          title={t("filters.title")}
          toggleLabel={t("filters.toggle", { count: hiddenCount })}
          clearLabel={t("filters.clear")}
          doneLabel={t("filters.done")}
          onClear={hasFilters ? clear : undefined}
        >
          {basic}
          {advanced}
          {rangeError}
        </PhoneFilterDialog>
        <span className="hidden sm:flex">
          <Button
            size="sm"
            variant="secondary"
            icon={<SlidersHorizontal />}
            label={
              advancedCount ? t("filters.advancedActive", { count: advancedCount }) : t("filters.advanced")
            }
            aria-expanded={isOpen}
            aria-controls={isOpen ? panelId : undefined}
            onClick={() => setIsOpen(!isOpen)}
          />
        </span>
        {hasFilters ? <Button size="sm" variant="ghost" label={t("filters.clear")} onClick={clear} /> : null}
      </div>
    </search>
  );
}
