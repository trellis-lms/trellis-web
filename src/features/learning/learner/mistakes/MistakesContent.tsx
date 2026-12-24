"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  MISTAKE_PRACTICE_SIZE,
  MISTAKE_SORTS,
  MISTAKE_STATES,
} from "@/entities/learning/mistakes/mistakes.constants";
import {
  filterMistakes,
  groupMistakes,
  mistakeOrigins,
  mistakeTotals,
} from "@/entities/learning/mistakes/mistakes.selectors";
import type { MistakeFilter, MistakeSort } from "@/entities/learning/mistakes/mistakes.types";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { LEARNING_ROUTES, MISTAKE_ORIGIN_PARAM } from "@/shared/constants/routes/learning.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { BookX, Info, RotateCcw, Trophy } from "@/ui/icons/lucide";
import { useSessionLink } from "../review/shared/useSessionLink";
import { MistakeGroupCard } from "./MistakeGroupCard";
import { MistakeOverview } from "./MistakeOverview";
import { MistakeRail } from "./MistakeRail";
import { useMistakes } from "./useMistakes";

const ALL = "all";
const SORTS: readonly MistakeSort[] = Object.values(MISTAKE_SORTS);
const STATES = Object.values(MISTAKE_STATES);
const START_FILTER: MistakeFilter = { source: "", origin: "", state: MISTAKE_STATES.OPEN, query: "" };

/** Everything the student got wrong and may see the answer to, grouped by where it was missed. */
export function MistakesContent() {
  const t = useTranslations("mistakes"),
    params = useSearchParams(),
    sessionLink = useSessionLink(),
    mistakes = useMistakes();
  const [filter, setFilter] = useState<MistakeFilter>(() => ({
    ...START_FILTER,
    origin: params.get(MISTAKE_ORIGIN_PARAM) ?? "",
  }));
  const [sort, setSort] = useState<MistakeSort>(MISTAKE_SORTS.RECENT);

  if (!mistakes) return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  const { entries, withheld, resultOnly } = mistakes.notebook;
  const now = new Date(mistakes.now);
  const totals = mistakeTotals(entries);
  // The counts on the state switch follow the other filters, so each segment says what it will show.
  const inScope = filterMistakes(entries, { ...filter, state: "" });
  const scoped = mistakeTotals(inScope);
  const shown = filterMistakes(entries, filter);
  const groups = groupMistakes(shown, sort, filter.origin || undefined);
  const origins = mistakeOrigins(
    filter.source ? filterMistakes(entries, { ...START_FILTER, state: "", source: filter.source }) : entries,
  );
  const isNarrowed = Boolean(filter.source || filter.origin || filter.query);
  const practiceCount = Math.min(
    MISTAKE_PRACTICE_SIZE,
    mistakeTotals(filterMistakes(entries, { ...filter, state: "", query: "" })).open,
  );
  const stateCounts = { [MISTAKE_STATES.OPEN]: scoped.open, [MISTAKE_STATES.FIXED]: scoped.fixed };

  const header = (
    <header className="flex min-w-0 flex-wrap items-start justify-between gap-4">
      <div className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </div>
      {practiceCount ? (
        <Button
          variant="primary"
          label={t("practise", { count: practiceCount })}
          icon={<Icon icon={RotateCcw} size="sm" />}
          {...sessionLink(
            LEARNING_ROUTES.mistakePractice({
              source: filter.source || undefined,
              origin: filter.origin || undefined,
            }),
          )}
        />
      ) : null}
    </header>
  );
  const hidden = [
    withheld ? t("withheld", { count: withheld }) : "",
    resultOnly ? t("resultOnly", { count: resultOnly }) : "",
  ].filter(Boolean);
  const hiddenNote = hidden.length ? (
    <p className="flex min-w-0 items-start gap-2 text-sm text-fg-muted">
      <Icon icon={Info} size="sm" className="mt-0.5 shrink-0" />
      <span className="min-w-0">{hidden.join(" ")}</span>
    </p>
  ) : null;

  if (!entries.length)
    return (
      <div className="flex min-w-0 flex-col gap-6">
        {header}
        <EmptyState
          icon={<Icon icon={BookX} size="lg" />}
          title={t("empty.title")}
          description={t("empty.note")}
          actions={
            <>
              <Button variant="primary" label={t("empty.assignments")} href={LEARNING_ROUTES.assignments} />
              <Button variant="secondary" label={t("empty.video")} href={VIDEO_STUDY_ROUTES.library} />
            </>
          }
        />
        {hiddenNote}
      </div>
    );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {header}
      <MistakeOverview
        totals={totals}
        source={filter.source}
        onSource={(source) => setFilter({ ...filter, source, origin: "" })}
      />
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <SegmentedControl
            label={t("filters.state")}
            value={filter.state || ALL}
            onChange={(value) =>
              setFilter({ ...filter, state: STATES.find((state) => state === value) ?? "" })
            }
          >
            {STATES.map((state) => (
              <SegmentedControlItem
                key={state}
                value={state}
                label={t(`states.${state}`, { count: stateCounts[state] })}
              />
            ))}
            <SegmentedControlItem value={ALL} label={t("states.all", { count: inScope.length })} />
          </SegmentedControl>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0 sm:col-span-2">
              <TextInput
                type="search"
                label={t("filters.search")}
                placeholder={t("filters.searchPlaceholder")}
                value={filter.query}
                onChange={(query) => setFilter({ ...filter, query })}
                autoComplete="off"
              />
            </div>
            <Selector
              label={t("filters.origin")}
              value={filter.origin || ALL}
              onChange={(value) => setFilter({ ...filter, origin: value === ALL ? "" : value })}
              options={[
                { value: ALL, label: t("filters.allOrigins") },
                ...origins.map((origin) => ({ value: origin.key, label: origin.title })),
              ]}
            />
            <Selector
              label={t("filters.sort")}
              value={sort}
              onChange={(value) => setSort(SORTS.find((item) => item === value) ?? MISTAKE_SORTS.RECENT)}
              options={SORTS.map((item) => ({ value: item, label: t(`sorts.${item}`) }))}
            />
          </div>
          {groups.length ? (
            <PagedList key={JSON.stringify([filter, sort])} items={groups} pageSize={LIST_PAGE_SIZES.ROWS}>
              {(page) =>
                page.map((group) => <MistakeGroupCard key={group.origin.key} group={group} now={now} />)
              }
            </PagedList>
          ) : isNarrowed && inScope.length === 0 ? (
            <EmptyState
              title={t("noMatch.title")}
              description={t("noMatch.note")}
              actions={
                <Button
                  variant="secondary"
                  label={t("noMatch.clear")}
                  onClick={() => setFilter(START_FILTER)}
                />
              }
            />
          ) : filter.state === MISTAKE_STATES.OPEN ? (
            <EmptyState
              icon={<Icon icon={Trophy} size="lg" />}
              title={t("allFixed.title")}
              description={t("allFixed.note")}
              actions={
                <Button
                  variant="secondary"
                  label={t("allFixed.show")}
                  onClick={() => setFilter({ ...filter, state: MISTAKE_STATES.FIXED })}
                />
              }
            />
          ) : (
            <EmptyState title={t("noneFixed.title")} description={t("noneFixed.note")} />
          )}
          {hiddenNote}
        </div>
        <MistakeRail entries={entries} now={now} />
      </div>
    </div>
  );
}
