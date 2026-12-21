"use client";
import { useTranslations } from "next-intl";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { RoundRow } from "./RoundRow";
import { isLiveRound, type ExamSummary, type RoundSummary } from "./examCatalog.utils";

export const ROUND_FOCUS = { ALL: "all", LIVE: "live", PENDING: "pending", READY: "ready" } as const;
export type RoundFocus = Exclude<(typeof ROUND_FOCUS)[keyof typeof ROUND_FOCUS], typeof ROUND_FOCUS.ALL>;
type Focus = (typeof ROUND_FOCUS)[keyof typeof ROUND_FOCUS];

const MATCHES: Record<Focus, (round: RoundSummary) => boolean> = {
  [ROUND_FOCUS.ALL]: () => true,
  [ROUND_FOCUS.LIVE]: (r) => isLiveRound(r.session),
  [ROUND_FOCUS.PENDING]: (r) => r.progress.pending > 0,
  [ROUND_FOCUS.READY]: (r) => r.progress.ready > 0,
};
const isFocus = (value: string): value is Focus => Object.values<string>(ROUND_FOCUS).includes(value);

/** Every round of every exam, newest exam first, narrowed to what the teacher came to look at. */
export function ExamRoundsList({
  exams,
  focus,
  onFocus,
  search,
  onSearch,
}: {
  exams: ExamSummary[];
  focus: Focus;
  onFocus: (focus: Focus) => void;
  search: string;
  onSearch: (search: string) => void;
}) {
  const t = useTranslations("instructor.exams");
  const needle = search.trim().toLocaleLowerCase();
  const rows = exams.flatMap((summary) =>
    summary.rounds
      .filter(
        (round) =>
          MATCHES[focus](round) &&
          `${round.session.settings.name} ${summary.latest.title}`.toLocaleLowerCase().includes(needle),
      )
      .map((round) => ({ round, title: summary.latest.title })),
  );
  return (
    <section className="min-w-0 space-y-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
        <TextInput label={t("searchRounds")} value={search} onChange={onSearch} />
        <Selector
          label={t("focusLabel")}
          value={focus}
          onChange={(value) => {
            if (isFocus(value)) onFocus(value);
          }}
          options={Object.values(ROUND_FOCUS).map((value) => ({ value, label: t(`focus.${value}`) }))}
        />
      </div>
      {rows.length ? (
        // A new filter or search starts again from the first page.
        <PagedList key={`${focus}:${search}`} items={rows} pageSize={LIST_PAGE_SIZES.ROUNDS}>
          {(pageRows) => (
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
              {pageRows.map(({ round, title }) => (
                <RoundRow key={round.session.id} round={round} examTitle={title} />
              ))}
            </ul>
          )}
        </PagedList>
      ) : (
        <EmptyState title={t("noRounds")} description={t("noRoundsNote")} />
      )}
    </section>
  );
}
