"use client";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { useDeferredValue, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useClasses } from "@/entities/classes/classes.queries";
import { ROUND_STATES } from "@/entities/examRounds/examRounds.constants";
import { useRounds } from "@/entities/examRounds/examRounds.queries";
import type { RoundListItem, RoundState } from "@/entities/examRounds/examRounds.types";
import { useExams } from "@/entities/questionBank/questionBank.queries";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime } from "@/shared/lib/format";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ChevronRight, Send } from "@/ui/icons/lucide";
import { RoundStateBadge } from "./RoundStateBadge";
import { useAllPages } from "@/shared/hooks/useAllPages";
import { useRoundErrorText } from "./useRoundErrorText";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { useAudienceLabel } from "./useAudienceLabel";

const ALL = "all";
const SKELETON_ROWS = 4;
const STATES: readonly RoundState[] = Object.values(ROUND_STATES);

/** Every round the teacher made, newest first, filtered by the server. */
export function LiveRoundListPage({ assessmentId, classId }: { assessmentId?: string; classId?: string }) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText();
  const [state, setState] = useState(ALL),
    [classFilter, setClassFilter] = useState(classId ?? ALL),
    [examFilter, setExamFilter] = useState(assessmentId ?? ALL),
    [search, setSearch] = useState("");
  const q = useDeferredValue(search.trim());
  const params = {
    state: STATES.find((value) => value === state),
    classId: classFilter === ALL ? undefined : classFilter,
    questionSetId: examFilter === ALL ? undefined : examFilter,
    q: q || undefined,
  };
  const rounds = useRounds(params);
  const isClassesOpen = useIsAreaOpen(AREA_SWITCHES.CLASSES);
  const classes = useClasses({ archived: false }),
    exams = useExams();
  useAllPages(classes);
  useAllPages(exams);
  const pager = useCursorPages(rounds, params);
  const items = pager.items ?? [];
  const isFiltered = Boolean(q) || state !== ALL || classFilter !== ALL || examFilter !== ALL;
  const assign = (
    <Button
      variant="primary"
      icon={<Icon icon={Send} size="sm" />}
      label={t("list.assign")}
      href={STUDIO_ROUTES.studioNewSession}
    />
  );
  const all = { value: ALL, label: t("list.all") };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("list.title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("list.intro")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" label={t("list.exams")} href={STUDIO_ROUTES.studioAssessments} />
          {assign}
        </div>
      </header>

      <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <TextInput label={t("list.search")} value={search} onChange={setSearch} hasClear />
        <Selector
          label={t("list.state")}
          value={state}
          onChange={setState}
          options={[all, ...STATES.map((value) => ({ value, label: t(`states.${value}`) }))]}
        />
        {isClassesOpen ? (
          <Selector
            label={t("list.class")}
            value={classFilter}
            onChange={setClassFilter}
            options={[
              all,
              ...(classes.data?.pages.flatMap((page) => page.items) ?? []).map((item) => ({
                value: item.id,
                label: item.name,
              })),
            ]}
          />
        ) : null}
        <Selector
          label={t("list.exam")}
          value={examFilter}
          onChange={setExamFilter}
          options={[
            all,
            ...(exams.data?.pages.flatMap((page) => page.items) ?? []).map((item) => ({
              value: item.id,
              label: item.title,
            })),
          ]}
        />
      </div>

      {rounds.isError ? (
        <ErrorState
          title={t("common.loadFailed")}
          description={errorText(rounds.error)}
          retryLabel={t("common.retry")}
          onRetry={() => void rounds.refetch()}
        />
      ) : null}
      {rounds.isPending ? (
        <div role="status" aria-label={t("common.loading")} className="flex flex-col gap-2">
          {Array.from({ length: SKELETON_ROWS }, (_, slot) => (
            <Skeleton key={slot} height={72} />
          ))}
        </div>
      ) : items.length ? (
        <ul
          aria-busy={rounds.isFetching}
          className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface"
        >
          {items.map((item) => (
            <li key={item.id}>
              <RoundRow item={item} />
            </li>
          ))}
        </ul>
      ) : rounds.isSuccess ? (
        <EmptyState
          title={t(isFiltered ? "list.noMatches" : "list.emptyTitle")}
          description={t(isFiltered ? "list.noMatchesNote" : "list.emptyNote")}
          actions={isFiltered ? undefined : assign}
        />
      ) : null}
      <CursorPager pager={pager} />
    </div>
  );
}

function RoundRow({ item }: { item: RoundListItem }) {
  const t = useTranslations("examRounds"),
    locale = useLocale() as Locale,
    audienceLabel = useAudienceLabel();
  const who = audienceLabel(item);
  const opens = formatDateTime(item.opensAt ?? item.createdAt, locale);
  const window = item.closedAt
    ? t("list.closed", { opens, closed: formatDateTime(item.closedAt, locale) })
    : item.closesAt
      ? t("list.window", {
          opens,
          closes: formatDateTime(item.closesAt, locale),
        })
      : t("list.noWindow");
  return (
    <Link
      href={STUDIO_ROUTES.studioSession(item.id)}
      className="grid min-w-0 gap-2 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-4"
    >
      <span className="min-w-0 space-y-1">
        <span className="flex flex-wrap items-center gap-2">
          <RoundStateBadge state={item.state} />
          <span className="font-semibold break-words">{item.name}</span>
        </span>
        <span className="block text-xs break-words text-fg-muted">
          {[item.exam.title === item.name ? "" : item.exam.title, who].filter(Boolean).join(" · ")}
        </span>
        <span className="block text-xs text-fg-muted">{window}</span>
      </span>
      <span className="text-sm text-fg-muted">
        {t("list.students", { count: item.participantCount ?? 0 })}
      </span>
      <span className="hidden sm:block">
        <Icon icon={ChevronRight} size="sm" color="secondary" />
      </span>
    </Link>
  );
}
