"use client";
import { useLocale, useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useMyAssignment } from "@/entities/examRounds/examRounds.queries";
import type { ExamAssignment } from "@/entities/examRounds/examRounds.types";
import { closingTimeOf, isOver } from "@/entities/examRounds/examRounds.utils";
import { ReturnButton } from "@/features/learning/shared/navigation/ReturnButton";
import type { Locale } from "@/i18n/routing";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatDateTime } from "@/shared/lib/format";
import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import { TrailName } from "@/shared/navigation/TrailName";
import { RICH_NODE } from "@/ui/editor/richText.document";
import type { RichDocument } from "@/ui/editor/richText.types";
import { RichTextRenderer } from "@/ui/editor/RichTextRenderer";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { AssignmentStatusBadges } from "./AssignmentStatusBadges";
import { AttemptPanel } from "./attempt/AttemptPanel";

/** When an assignment runs, what its rules are, what the teacher wrote, and the way into the paper. */
export function LiveAssignmentDetail({ roundId, from }: { roundId: string; from?: string }) {
  const t = useTranslations("examRounds"),
    tRoot = useTranslations();
  const assignment = useMyAssignment(roundId);
  const back = <ReturnButton from={from} fallback={LEARNING_ROUTES.assignments} />;

  if (assignment.isPending)
    return (
      <div role="status" aria-label={t("common.loading")} className="flex flex-col gap-4">
        <Skeleton height={96} />
        <Skeleton height={200} />
      </div>
    );
  if (!assignment.data) {
    const isMissing = ApiError.is(assignment.error) && assignment.error.status === HTTP_STATUS.NOT_FOUND;
    return (
      <div className="space-y-4">
        {back}
        {isMissing ? (
          <EmptyState title={t("student.notFoundTitle")} description={t("student.notFoundNote")} />
        ) : (
          <ErrorState
            title={t("common.loadFailed")}
            description={getApiErrorMessage(assignment.error, tRoot)}
            retryLabel={t("common.retry")}
            onRetry={() => void assignment.refetch()}
          />
        )}
      </div>
    );
  }
  return (
    <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-5">
      {back}
      <Detail detail={assignment.data} />
    </div>
  );
}

function Detail({ detail }: { detail: ExamAssignment }) {
  const t = useTranslations("examRounds"),
    locale = useLocale() as Locale;
  const { item } = detail;
  const at = (iso: string | undefined, fallback: string) => (iso ? formatDateTime(iso, locale) : fallback);
  const facts = [
    { key: "opens", value: at(item.opensAt ?? item.publishedAt, t("student.anytime")) },
    {
      key: "closes",
      value: at(closingTimeOf(item), t(isOver(item) ? "student.closed" : "student.neverCloses")),
    },
    ...(item.dueAt ? [{ key: "due", value: at(item.dueAt, "") } as const] : []),
    {
      key: "duration",
      value: detail.durationMinutes
        ? t("common.minutes", { count: detail.durationMinutes })
        : t("common.unlimited"),
    },
    {
      key: "attempts",
      value: detail.maxAttempts ? t("common.attempts", { count: detail.maxAttempts }) : t("common.unlimited"),
    },
    {
      key: "paper",
      value: t("common.paper", { count: detail.questionCount ?? 0, points: detail.totalPoints }),
    },
  ] as const;
  // Before the first start the attempt panel lists every rule; this panel would repeat it.
  const showsNotice = Boolean(item.canStart && !item.runningAttemptId && !item.attemptsUsed);
  const rules = [
    ...(detail.requireFullScreen ? [t("student.fullScreen")] : []),
    ...(detail.leaveLimit ? [t("student.leaveLimit", { count: detail.leaveLimit })] : []),
  ];

  return (
    <>
      <TrailName name={item.name} />
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <AssignmentStatusBadges item={item} />
        </div>
        <h1 className="text-2xl font-semibold break-words">{item.name}</h1>
        <p className="text-sm break-words text-fg-muted">
          {[item.className, t(`modes.${detail.mode}`), detail.paperHeader].filter(Boolean).join(" · ")}
        </p>
      </header>
      {item.restricted ? (
        <p role="status" className="rounded-control bg-warning-subtle p-3 text-sm">
          {t("student.restricted")}
        </p>
      ) : null}
      <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
        {facts.map((fact) => (
          <div key={fact.key} className="min-w-0 rounded-card border border-border bg-surface p-4">
            <dt className="text-xs text-fg-muted">{t(`student.facts.${fact.key}`)}</dt>
            <dd className="mt-1 text-sm font-semibold break-words">{fact.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-fg-muted">
        {[
          item.dueAt ? t(`latePolicies.${detail.latePolicy}`) : "",
          t("common.yourZone", { zone: viewerTimeZone() }),
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <AttemptPanel detail={detail} />
      {showsNotice ? null : (
        <Panel title={t("student.rules")}>
          {rules.length ? (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fg-muted">{t("student.noRules")}</p>
          )}
        </Panel>
      )}
      <TextPanel title={t("student.instructions")} value={detail.instructions} />
      <TextPanel title={t("student.notice")} value={detail.notice} />
    </>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 space-y-3 rounded-card border border-border bg-surface p-5">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function TextPanel({ title, value }: { title: string; value: unknown }) {
  const t = useTranslations("examRounds.student");
  const document = value as RichDocument | undefined;
  // The editor leaves an empty paragraph behind, which is no text at all.
  if (!document?.content?.some((node) => node.type !== RICH_NODE.PARAGRAPH || node.content?.length))
    return null;
  return (
    <Panel title={title}>
      <div className="min-w-0 text-sm break-words">
        <RichTextRenderer value={document} unavailableLabel={t("unavailableText")} tableLabel={t("table")} />
      </div>
    </Panel>
  );
}
