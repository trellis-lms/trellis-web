"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { SharedExam } from "@/entities/questionSetSharing/questionSetSharing.api";
import { SHARED_EXAM_PAGE_SIZE } from "@/entities/questionSetSharing/questionSetSharing.constants";
import { useSharedExams } from "@/entities/questionSetSharing/questionSetSharing.queries";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { FIRST_PAGE, FIRST_URL_PAGE } from "@/shared/constants/pagination";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDate } from "@/shared/lib/format";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { PhoneFilterDialog } from "@/ui/filters/PhoneFilterDialog";
import { Users } from "@/ui/icons/lucide";
import { AccessPathBadges } from "./AccessPathBadges";
import { EXAM_AREA_VIEWS, ExamAreaSwitch } from "./ExamAreaSwitch";
import { useSharedExamFilters } from "./useSharedExamFilters";

const SKELETON_ROWS = 3;
const ALL = "all";

/** Exams other people shared with the reader, searched and paged on the server. */
export function SharedExamsPage() {
  const t = useTranslations("examSharing.list"),
    tRoot = useTranslations();
  const filters = useSharedExamFilters();
  const exams = useSharedExams(filters.query);
  const data = exams.data;
  const subjects = [...(data?.subjects ?? [])];
  // The chosen subject stays listed even when nothing shared carries it any more.
  if (filters.query.subject && !subjects.includes(filters.query.subject))
    subjects.push(filters.query.subject);
  const subjectField = (
    <Selector
      label={t("subject")}
      value={filters.query.subject ?? ALL}
      onChange={(value) => filters.setSubject(value === ALL ? undefined : value)}
      options={[
        { value: ALL, label: t("allSubjects") },
        ...subjects.map((subject) => ({ value: subject, label: subject })),
      ]}
    />
  );

  let body;
  if (exams.isError)
    body = (
      <ErrorState
        title={t("loadFailed")}
        description={getApiErrorMessage(exams.error, tRoot)}
        retryLabel={t("retry")}
        onRetry={() => void exams.refetch()}
      />
    );
  else if (!data)
    body = (
      <div role="status" aria-label={t("loading")} className="flex flex-col gap-3">
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <Skeleton key={index} height={80} />
        ))}
      </div>
    );
  else if (!data.total)
    body = filters.isFiltered ? (
      <EmptyState
        title={t("noMatchTitle")}
        description={t("noMatchNote")}
        actions={<Button variant="secondary" label={t("clearFilters")} onClick={filters.clear} />}
      />
    ) : (
      <EmptyState
        icon={<Icon icon={Users} size="lg" />}
        title={t("emptyTitle")}
        description={t("emptyNote")}
      />
    );
  else if (!data.items.length)
    body = (
      <EmptyState
        title={t("pageGoneTitle")}
        actions={
          <Button variant="secondary" label={t("firstPage")} onClick={() => filters.setPage(FIRST_PAGE)} />
        }
      />
    );
  else
    body = (
      <div className="flex min-w-0 flex-col gap-4">
        <ul
          aria-busy={exams.isPlaceholderData || undefined}
          className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface"
        >
          {data.items.map((exam) => (
            <Row key={exam.id} exam={exam} />
          ))}
        </ul>
        {data.total > (data.size ?? SHARED_EXAM_PAGE_SIZE) ? (
          <Pagination
            size="sm"
            label={t("pagination")}
            page={(data.page ?? FIRST_PAGE) + FIRST_URL_PAGE}
            pageSize={data.size ?? SHARED_EXAM_PAGE_SIZE}
            totalItems={data.total}
            onChange={(next) => filters.setPage(next - FIRST_URL_PAGE)}
          />
        ) : null}
      </div>
    );

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </header>
      <ExamAreaSwitch current={EXAM_AREA_VIEWS.SHARED} />
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 sm:w-80">
          <TextInput
            type="search"
            label={t("search")}
            value={filters.search}
            onChange={filters.setSearch}
            autoComplete="off"
            width="100%"
          />
        </div>
        <div className="hidden w-60 sm:block">{subjectField}</div>
        <div className="flex flex-wrap items-center gap-2 sm:hidden">
          <PhoneFilterDialog
            title={t("filterTitle")}
            toggleLabel={t("filterToggle", { count: filters.activeCount })}
            clearLabel={t("clearFilters")}
            doneLabel={t("filterDone")}
            onClear={filters.isFiltered ? filters.clear : undefined}
          >
            {subjectField}
          </PhoneFilterDialog>
          {filters.query.subject ? <Badge variant="info" label={filters.query.subject} /> : null}
        </div>
        {filters.isFiltered ? (
          <span className="hidden sm:block">
            <Button variant="ghost" size="sm" label={t("clearFilters")} onClick={filters.clear} />
          </span>
        ) : null}
      </div>
      {body}
    </div>
  );
}

function Row({ exam }: { exam: SharedExam }) {
  const t = useTranslations("examSharing.list"),
    locale = useLocale() as Locale;
  return (
    <li>
      <Link
        href={STUDIO_ROUTES.studioSharedExam(exam.id)}
        className="group flex min-w-0 flex-col gap-2 p-4 transition-colors duration-fast hover:bg-surface-hover sm:flex-row sm:items-center sm:justify-between"
      >
        <span className="min-w-0">
          <span className="block font-semibold break-words group-hover:underline">{exam.title}</span>
          <span className="mt-1 block text-xs text-fg-muted">
            {[
              exam.subject,
              t("meta", { questions: exam.questionCount ?? 0, points: exam.totalPoints }),
              exam.ownerName ? t("sharedBy", { name: exam.ownerName }) : null,
              formatDate(exam.sharedAt, locale),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        <AccessPathBadges paths={exam.accessPaths} />
      </Link>
    </li>
  );
}
