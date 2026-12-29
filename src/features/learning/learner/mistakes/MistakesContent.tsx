"use client";

import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Pagination } from "@astryxdesign/core/Pagination";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { MISTAKE_PRACTICE_SIZE, MISTAKE_STATES } from "@/entities/learning/mistakes/mistakes.constants";
import {
  useMistakeList,
  useMistakeSummary,
  useOpenMistakeCount,
} from "@/entities/learning/mistakes/mistakes.queries";
import { groupMistakes } from "@/entities/learning/mistakes/mistakes.selectors";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { FIRST_URL_PAGE } from "@/shared/constants/pagination";
import { HTTP_STATUS } from "@/shared/constants/http";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { BookX, Info, RotateCcw, Trophy } from "@/ui/icons/lucide";
import { useSessionLink } from "../review/shared/useSessionLink";
import { MistakeFilters } from "./MistakeFilters";
import { MistakeGroupCard } from "./MistakeGroupCard";
import { MistakeOverview } from "./MistakeOverview";
import { MistakeRail } from "./MistakeRail";
import { ALL, useMistakeFilters } from "./useMistakeFilters";

const STATES = Object.values(MISTAKE_STATES);
const SKELETON_HEIGHTS = [112, 48, 240];

/** Everything the student got wrong and may see the answer to, grouped by where it was missed. */
export function MistakesContent() {
  const hasVideo = useIsRouteOpen(VIDEO_STUDY_ROUTES.library);
  const t = useTranslations("mistakes"),
    tRoot = useTranslations(),
    sessionLink = useSessionLink(),
    filters = useMistakeFilters();
  const { query } = filters;
  const list = useMistakeList(query);
  const summary = useMistakeSummary();
  const practisable = useOpenMistakeCount({ source: query.source, origin: query.origin });

  const data = list.data;
  // Entries fixed or deleted elsewhere can leave the page asked for behind the last one.
  const lastPage = data ? Math.max(Math.ceil(data.total / data.size) - 1, 0) : 0;
  const isPastEnd = Boolean(data && !list.isPlaceholderData && data.page > lastPage);
  const { setPage } = filters;
  useEffect(() => {
    if (isPastEnd) setPage(lastPage);
  }, [isPastEnd, lastPage, setPage]);

  const error = list.error ?? summary.error;
  if (ApiError.is(error) && error.status === HTTP_STATUS.FORBIDDEN)
    return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;

  const practiceCount = Math.min(MISTAKE_PRACTICE_SIZE, practisable);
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
              source: query.source || undefined,
              origin: query.origin || undefined,
            }),
          )}
        />
      ) : null}
    </header>
  );

  if (!data || !summary.data)
    return (
      <div className="flex min-w-0 flex-col gap-6">
        {header}
        {error ? (
          <ErrorState
            title={t("loadFailed")}
            description={getApiErrorMessage(error, tRoot)}
            retryLabel={t("retry")}
            onRetry={() => {
              void list.refetch();
              void summary.refetch();
            }}
          />
        ) : (
          <div role="status" aria-label={t("loading")} className="flex flex-col gap-4">
            {SKELETON_HEIGHTS.map((height) => (
              <Skeleton key={height} height={height} />
            ))}
          </div>
        )}
      </div>
    );

  const { bySource, hiddenExams, resultOnly } = summary.data;
  const now = new Date();
  const groups = groupMistakes(data.items, query.origin || undefined);
  const stateCounts = { [MISTAKE_STATES.OPEN]: data.open, [MISTAKE_STATES.FIXED]: data.fixed };
  const isEmpty = Object.values(bySource).every((count) => count.open + count.fixed === 0);

  const hidden = [
    hiddenExams ? t("withheld", { count: hiddenExams }) : "",
    resultOnly ? t("resultOnly", { count: resultOnly }) : "",
  ].filter(Boolean);
  const hiddenNote = hidden.length ? (
    <p className="flex min-w-0 items-start gap-2 text-sm text-fg-muted">
      <Icon icon={Info} size="sm" className="mt-0.5 shrink-0" />
      <span className="min-w-0">{hidden.join(" ")}</span>
    </p>
  ) : null;

  if (isEmpty)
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
              {hasVideo ? (
                <Button variant="secondary" label={t("empty.video")} href={VIDEO_STUDY_ROUTES.library} />
              ) : null}
            </>
          }
        />
        {hiddenNote}
      </div>
    );

  let body;
  if (groups.length)
    body = (
      <div aria-busy={list.isPlaceholderData || undefined} className="flex min-w-0 flex-col gap-4">
        {groups.map((group) => (
          <MistakeGroupCard key={group.origin.key} group={group} now={now} />
        ))}
        {data.total > data.size ? (
          <Pagination
            size="sm"
            label={t("pagination")}
            page={data.page + FIRST_URL_PAGE}
            pageSize={data.size}
            totalItems={data.total}
            onChange={(next) => filters.setPage(next - FIRST_URL_PAGE)}
          />
        ) : null}
      </div>
    );
  else if (filters.isNarrowed && data.open + data.fixed === 0)
    body = (
      <EmptyState
        title={t("noMatch.title")}
        description={t("noMatch.note")}
        actions={<Button variant="secondary" label={t("noMatch.clear")} onClick={filters.clear} />}
      />
    );
  else if (query.state === MISTAKE_STATES.OPEN)
    body = (
      <EmptyState
        icon={<Icon icon={Trophy} size="lg" />}
        title={t("allFixed.title")}
        description={t("allFixed.note")}
        actions={
          <Button
            variant="secondary"
            label={t("allFixed.show")}
            onClick={() => filters.setState(MISTAKE_STATES.FIXED)}
          />
        }
      />
    );
  else body = <EmptyState title={t("noneFixed.title")} description={t("noneFixed.note")} />;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {header}
      <MistakeOverview bySource={bySource} source={query.source} onSource={filters.setSource} />
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <SegmentedControl
            size="sm"
            label={t("filters.state")}
            value={query.state || ALL}
            onChange={(value) => filters.setState(STATES.find((state) => state === value) ?? "")}
          >
            {STATES.map((state) => (
              <SegmentedControlItem
                key={state}
                value={state}
                label={t(`states.${state}`, { count: stateCounts[state] })}
              />
            ))}
            <SegmentedControlItem value={ALL} label={t("states.all", { count: data.open + data.fixed })} />
          </SegmentedControl>
          <MistakeFilters filters={filters} chosen={groups[0]?.origin} />
          {body}
          {hiddenNote}
        </div>
        <MistakeRail summary={summary.data} now={now} />
      </div>
    </div>
  );
}
