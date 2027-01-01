"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Switch } from "@astryxdesign/core/Switch";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import { MOCK_HISTORY_PAGE_SIZE, MOCK_MAX_MINUTES } from "@/entities/learning/selfStudy/mockExam.constants";
import { useMockExamPage } from "@/entities/learning/selfStudy/mockExam.queries";
import type { MockExamListItem, MockExamSettings } from "@/entities/learning/selfStudy/mockExam.types";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { FIRST_URL_PAGE } from "@/shared/constants/pagination";
import { formatDateTime } from "@/shared/lib/format";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ChevronRight, Play } from "@/ui/icons/lucide";

const DEFAULT_MINUTES = 30;

/** The settings of the next exam, above the ones already sat. */
export function MockExamStart({
  setId,
  total,
  wrong,
  isStarting,
  onStart,
  onOpen,
}: {
  setId: string;
  total: number;
  wrong: number;
  isStarting: boolean;
  onStart: (settings: MockExamSettings) => void;
  onOpen: (examId: string) => void;
}) {
  const t = useTranslations("selfStudy.mock");
  const [count, setCount] = useState<number | null>(null);
  const [isTimed, setTimed] = useState(true);
  const [minutes, setMinutes] = useState(Math.min(DEFAULT_MINUTES, MOCK_MAX_MINUTES));
  const [shuffle, setShuffle] = useState(true);
  const [onlyWrong, setOnlyWrong] = useState(false);
  const isWrongOnly = onlyWrong && wrong > 0;
  const pool = isWrongOnly ? wrong : total;
  const asked = Math.min(count ?? pool, pool);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <section className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">{t("title")}</h2>
          <p className="mt-1 text-sm text-fg-muted">{t("note")}</p>
        </div>
        <NumberInput
          label={t("count", { total: pool })}
          value={asked}
          onChange={(value) => setCount(Math.min(pool, Math.max(1, Math.round(value))))}
        />
        <Switch label={t("timed")} value={isTimed} onChange={setTimed} />
        {isTimed ? (
          <NumberInput
            label={t("minutes")}
            value={minutes}
            onChange={(value) => setMinutes(Math.min(MOCK_MAX_MINUTES, Math.max(1, Math.round(value))))}
          />
        ) : null}
        <Switch label={t("shuffle")} value={shuffle} onChange={setShuffle} />
        <Switch
          label={t("onlyWrong", { count: wrong })}
          value={isWrongOnly}
          isDisabled={wrong === 0}
          onChange={setOnlyWrong}
        />
        <div>
          <Button
            variant="primary"
            label={t("start")}
            icon={<Icon icon={Play} size="sm" />}
            isLoading={isStarting}
            isDisabled={total === 0}
            onClick={() =>
              onStart({
                questionCount: asked,
                timeLimitMinutes: isTimed ? minutes : undefined,
                shuffle,
                onlyWrong: isWrongOnly,
              })
            }
          />
        </div>
      </section>
      <History setId={setId} onOpen={onOpen} />
    </div>
  );
}

function History({ setId, onOpen }: { setId: string; onOpen: (examId: string) => void }) {
  const t = useTranslations("selfStudy.mock"),
    tShell = useTranslations("shell"),
    tRoot = useTranslations(),
    tCommon = useTranslations("common.actions"),
    locale = useLocale() as Locale;
  const [page, setPage] = useState(0);
  const history = useMockExamPage(setId, page);
  const data = history.data;

  if (history.isError && !data)
    return (
      <ErrorState
        title={t("loadFailed")}
        description={getApiErrorMessage(history.error, tRoot)}
        retryLabel={tCommon("retry")}
        onRetry={() => void history.refetch()}
      />
    );
  if (!data) return <Skeleton className="h-32 w-full rounded-card" aria-label={t("loading")} />;

  const line = (item: MockExamListItem) => {
    if (!item.submittedAt) return t("historyOpen", { total: item.questionCount });
    if (!item.markedCount) return t("historyEssay", { total: item.questionCount });
    return t("historyLine", {
      right: item.rightCount ?? 0,
      marked: item.markedCount,
      total: item.questionCount,
    });
  };

  return (
    <section className="min-w-0 space-y-3">
      <h2 className="text-lg font-semibold">{t("history")}</h2>
      {data.items.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {data.items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onOpen(item.id)}
                className="flex w-full min-w-0 items-center gap-3 px-4 py-3 text-left transition-colors duration-fast hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{formatDateTime(item.startedAt, locale)}</span>
                  <span className="block text-xs text-fg-muted">{line(item)}</span>
                </span>
                {!item.submittedAt ? (
                  <Badge variant="info" label={t("resume")} />
                ) : item.score === undefined || item.score === null ? (
                  <Badge variant="neutral" label={t("selfCheck")} />
                ) : (
                  <PaperScore score={item.score} maximum={GRADE_SCALE} className="shrink-0 text-sm" />
                )}
                <Icon icon={ChevronRight} size="sm" color="secondary" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-border bg-surface p-4 text-sm text-fg-muted">
          {t("noHistory")}
        </p>
      )}
      {data.total > MOCK_HISTORY_PAGE_SIZE ? (
        <div className="flex justify-center">
          <Pagination
            size="sm"
            label={tShell("pagination")}
            page={page + FIRST_URL_PAGE}
            pageSize={MOCK_HISTORY_PAGE_SIZE}
            totalItems={data.total}
            onChange={(next) => setPage(next - FIRST_URL_PAGE)}
          />
        </div>
      ) : null}
    </section>
  );
}
