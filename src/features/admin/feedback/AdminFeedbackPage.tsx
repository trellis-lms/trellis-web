"use client";

import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  FEEDBACK_SEARCH_DEBOUNCE_MS,
  FEEDBACK_SEARCH_MAX_LENGTH,
} from "@/entities/feedback/feedback.constants";
import {
  isStaleFeedback,
  useAdminFeedback,
  useChangeFeedbackState,
} from "@/entities/feedback/feedback.queries";
import type { AdminFeedback, FeedbackState } from "@/entities/feedback/feedback.types";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage, useApiErrorHandler } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { formatNumber } from "@/shared/lib/format";
import { screenStateOf } from "@/shared/lib/screenState";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { PhoneFilterDialog } from "@/ui/filters/PhoneFilterDialog";
import { Search } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";
import { FeedbackFilterFields } from "./FeedbackFilterFields";
import { FeedbackItem } from "./FeedbackItem";
import { useFeedbackSearch } from "./useFeedbackSearch";

const SEARCH_INPUT_TYPE = "search";
const SKELETON_ROWS = 4;

export function AdminFeedbackPage() {
  return (
    <RequirePermission permission={PERMISSIONS.FEEDBACK_MANAGE}>
      <FeedbackList />
    </RequirePermission>
  );
}

function FeedbackList() {
  const t = useTranslations("feedback.admin");
  const tAll = useTranslations();
  const locale = useLocale() as Locale;
  const { filters, isFiltered, change, clear } = useFeedbackSearch();
  // The input follows every keystroke; only the address (and so the request) waits for a pause.
  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const applySearch = useDebouncedCallback(
    (value: string) => change({ q: value.trim() || undefined }),
    FEEDBACK_SEARCH_DEBOUNCE_MS,
  );
  const list = useAdminFeedback(filters);
  const pager = useCursorPages<AdminFeedback>(
    {
      data: list.data,
      hasNextPage: list.hasNextPage,
      isFetchingNextPage: list.isFetchingNextPage,
      fetchNextPage,
    },
    filters,
  );
  const items = pager.items;
  const changeState = useChangeFeedbackState();
  const showToast = useAppToast();
  const handleApiError = useApiErrorHandler();
  // A next page that fails keeps the rows already on screen, so it is not the screen's error state.
  const state = screenStateOf(
    { isPending: list.isPending, isError: list.isError && !list.data, error: list.error },
    { isEmpty: items?.length === 0 },
  );
  const choiceCount = [filters.kind, filters.state].filter(Boolean).length;
  const resetFilters = () => {
    setSearchInput("");
    clear();
  };

  // Every state renders the same shape with the toolbar first, so the search box keeps its focus.
  const frame = (body: ReactNode) => (
    <>
      <div className="mb-4 flex flex-col gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div className="w-full min-w-0 sm:w-72">
            <TextInput
              label={t("search")}
              isLabelHidden
              size="sm"
              placeholder={t("searchHint")}
              type={SEARCH_INPUT_TYPE}
              startIcon={Search}
              width="100%"
              value={searchInput}
              onChange={(next) => {
                const value = next.slice(0, FEEDBACK_SEARCH_MAX_LENGTH);
                setSearchInput(value);
                applySearch(value);
              }}
            />
          </div>
          <PhoneFilterDialog
            title={t("filterTitle")}
            toggleLabel={t("filterToggle", { count: choiceCount })}
            clearLabel={t("clear")}
            doneLabel={t("filterDone")}
            onClear={isFiltered ? resetFilters : undefined}
          >
            <FeedbackFilterFields filters={filters} onChange={change} />
          </PhoneFilterDialog>
          <div className="hidden flex-wrap items-center gap-2 sm:flex">
            <FeedbackFilterFields filters={filters} onChange={change} isLabelHidden />
          </div>
          {isFiltered ? <Button variant="ghost" size="sm" label={t("clear")} onClick={resetFilters} /> : null}
        </div>
        {items?.length ? (
          <Text type="supporting">{t("count", { count: formatNumber(items.length, locale) })}</Text>
        ) : null}
      </div>
      {body}
    </>
  );
  const errorView = frame(
    <ErrorState
      title={t("errorTitle")}
      description={getApiErrorMessage(list.error, tAll)}
      retryLabel={tAll("common.actions.retry")}
      onRetry={() => void list.refetch()}
    />,
  );

  return (
    <PageShell
      title={t("title")}
      description={t("description")}
      state={state}
      loading={frame(
        <ul className="flex flex-col gap-2">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <li key={index}>
              <Skeleton className="h-32 w-full rounded-card" />
            </li>
          ))}
        </ul>,
      )}
      empty={frame(
        <EmptyState
          title={isFiltered ? t("emptyFilteredTitle") : t("emptyTitle")}
          description={isFiltered ? t("emptyFilteredDescription") : t("emptyDescription")}
          actions={isFiltered ? <Button label={t("clear")} onClick={resetFilters} /> : undefined}
        />,
      )}
      error={errorView}
      notFound={errorView}
    >
      {items
        ? frame(
            <>
              <ul className="divide-y divide-border rounded-card border border-border bg-surface">
                {items.map((item) => (
                  <li key={item.id}>
                    <FeedbackItem
                      item={item}
                      isSaving={changeState.isPending && changeState.variables.item.id === item.id}
                      onStateChange={(next) => save(item, next)}
                    />
                  </li>
                ))}
              </ul>
              <div className="mt-4">
                <CursorPager pager={pager} />
              </div>
            </>,
          )
        : null}
    </PageShell>
  );

  function save(item: AdminFeedback, next: FeedbackState) {
    changeState.mutate(
      { item, state: next },
      {
        onSuccess: () => showToast({ body: t("stateSaved") }),
        onError: (error) => {
          if (isStaleFeedback(error)) showToast({ body: t("conflict"), tone: TOAST_TONES.ERROR });
          else handleApiError(error);
        },
      },
    );
  }

  async function fetchNextPage() {
    const result = await list.fetchNextPage();
    if (result.isError) handleApiError(result.error);
  }
}
