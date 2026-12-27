"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { DEVICE_QUERY, DEVICE_VIEWS } from "@/entities/examDevices/examDevices.constants";
import { useDeviceEvents, useExamLocks } from "@/entities/examDevices/examDevices.queries";
import type { ExamLock } from "@/entities/examDevices/examDevices.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { screenStateOf } from "@/shared/lib/screenState";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { PhoneFilterDialog } from "@/ui/filters/PhoneFilterDialog";
import { PageShell } from "@/ui/layout/PageShell";
import { DeviceFilterFields } from "./DeviceFilterFields";
import { EventCard, LockCard } from "./DeviceCards";
import { MoveDeviceDialog } from "./MoveDeviceDialog";
import { useDeviceFilters } from "./useDeviceFilters";

type Props = {
  /** Set on a round's own page, which then needs no round search. */
  roundId?: string;
  title?: string;
  description?: string;
  sessionsHref?: (userId: string) => string;
};

/** Running locked papers and device conflicts, one numbered server page at a time. */
export function ExamDevicePanel({ roundId, title, description, sessionsHref }: Props) {
  const t = useTranslations("examRounds.devices");
  const tAll = useTranslations();
  const state = useDeviceFilters(roundId);
  const { view, filters, count, write, clear } = state;
  const isLocks = view === DEVICE_VIEWS.LOCKS;
  const locks = useExamLocks(filters, isLocks);
  const events = useDeviceEvents(filters, !isLocks);
  const lockPages = useCursorPages(locks, filters);
  const eventPages = useCursorPages(events, filters);
  const query = isLocks ? locks : events;
  const pager = isLocks ? lockPages : eventPages;
  const [moving, setMoving] = useState<ExamLock | null>(null);

  const toolbar = (
    <div className="mb-4 flex min-w-0 flex-col gap-3">
      <TabList
        value={view}
        onChange={(next) => write({ [DEVICE_QUERY.VIEW]: next })}
        aria-label={t("title")}
        hasDivider
      >
        <Tab value={DEVICE_VIEWS.LOCKS} label={t("locks")} />
        <Tab value={DEVICE_VIEWS.EVENTS} label={t("events")} />
      </TabList>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <PhoneFilterDialog
          title={t("filterTitle")}
          toggleLabel={t("filterToggle", { count })}
          clearLabel={t("clear")}
          doneLabel={t("done")}
          onClear={count ? clear : undefined}
        >
          <DeviceFilterFields state={state} hasRoundSearch={!roundId} />
        </PhoneFilterDialog>
        <div className="hidden min-w-0 flex-wrap items-center gap-2 sm:flex">
          <DeviceFilterFields state={state} hasRoundSearch={!roundId} isLabelHidden />
        </div>
        {count ? <Button variant="ghost" size="sm" label={t("clear")} onClick={clear} /> : null}
        <Button
          variant="ghost"
          size="sm"
          label={t("refresh")}
          isLoading={query.isRefetching}
          onClick={() => void query.refetch()}
        />
      </div>
    </div>
  );

  return (
    <>
      <PageShell
        title={title}
        description={description}
        state={screenStateOf(query, { isEmpty: pager.items?.length === 0 })}
        loading={
          <>
            {toolbar}
            <div className="flex flex-col gap-3">
              <Skeleton className="h-28 w-full rounded-card" />
              <Skeleton className="h-28 w-full rounded-card" />
            </div>
          </>
        }
        empty={
          <>
            {toolbar}
            <EmptyState
              title={count ? t("noMatchTitle") : t(isLocks ? "noLocksTitle" : "noEventsTitle")}
              description={count ? t("noMatchNote") : t(isLocks ? "noLocksNote" : "noEventsNote")}
              actions={count ? <Button label={t("clear")} onClick={clear} /> : undefined}
            />
          </>
        }
        error={
          <>
            {toolbar}
            <ErrorState
              title={t("loadFailed")}
              description={getApiErrorMessage(query.error, tAll)}
              retryLabel={tAll("common.actions.retry")}
              onRetry={() => void query.refetch()}
            />
          </>
        }
        notFound={<EmptyState title={t("notFoundTitle")} description={t("notFoundNote")} />}
      >
        {toolbar}
        <ul className="flex flex-col gap-3">
          {isLocks
            ? lockPages.items?.map((lock) => (
                <LockCard
                  key={lock.attemptId}
                  lock={lock}
                  sessionsHref={lock.studentId && sessionsHref ? sessionsHref(lock.studentId) : undefined}
                  onRecover={lock.recoverable ? () => setMoving(lock) : undefined}
                />
              ))
            : eventPages.items?.map((event) => <EventCard key={event.id} event={event} />)}
        </ul>
        <div className="mt-4">
          <CursorPager pager={pager} />
        </div>
      </PageShell>
      {moving ? (
        <MoveDeviceDialog
          attemptId={moving.attemptId}
          name={moving.personName || t("unknownPerson")}
          onClose={() => setMoving(null)}
        />
      ) : null}
    </>
  );
}
