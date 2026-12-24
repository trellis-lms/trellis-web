"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useGradeHistory } from "@/entities/examPapers/examPapers.queries";
import type { TeacherPaper } from "@/entities/examPapers/examPapers.types";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import type { Locale } from "@/i18n/routing";
import { CLIENT_UNKNOWN, parseClientLabel } from "@/shared/lib/clientLabel";
import { formatDateTime, formatDateTimeSeconds } from "@/shared/lib/format";
import { useRoundErrorText } from "../../sessions/live/useRoundErrorText";

const SECONDS_PER_MINUTE = 60;
const MS_PER_SECOND = 1000;
const FOLD = "min-w-0 rounded-card border border-border bg-surface";
const FOLD_TITLE = "cursor-pointer p-4 text-sm font-semibold";

/** Who marked the paper and when, then how it was taken; both folded, since most papers need neither. */
export function PaperRecord({ paper }: { paper: TeacherPaper }) {
  return (
    <>
      <GradeHistory attemptId={paper.attemptId} />
      <AttemptRecord paper={paper} />
    </>
  );
}

function GradeHistory({ attemptId }: { attemptId: string }) {
  const t = useTranslations("examRounds"),
    tGrading = useTranslations("instructor.grading"),
    errorText = useRoundErrorText(),
    locale = useLocale() as Locale;
  const [isOpen, setIsOpen] = useState(false);
  const history = useGradeHistory(attemptId, isOpen);
  return (
    <details className={FOLD} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
      <summary className={FOLD_TITLE}>{tGrading("history")}</summary>
      <div className="border-t border-border">
        {history.data ? (
          <ol className="divide-y divide-border">
            {history.data.items.map((entry) => (
              <li key={entry.number} className="flex min-w-0 items-start justify-between gap-3 px-4 py-3">
                <span className="min-w-0 text-sm">
                  <span className="block break-words">
                    {entry.reason ?? t(entry.automatic ? "paper.history.automatic" : "paper.history.first")}
                  </span>
                  <span className="block text-xs text-fg-muted">
                    {[
                      entry.automatic ? null : entry.gradedByName,
                      formatDateTime(entry.gradedAt, locale),
                      entry.pendingCount ? tGrading("pendingCount", { count: entry.pendingCount }) : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 text-sm">
                  <PaperScore score={entry.score} maximum={entry.maxScore} />
                </span>
              </li>
            ))}
          </ol>
        ) : history.isError ? (
          <p role="alert" className="p-4 text-sm text-danger">
            {errorText(history.error)}
          </p>
        ) : (
          <div className="p-4">
            <Skeleton height={48} />
          </div>
        )}
      </div>
    </details>
  );
}

function AttemptRecord({ paper }: { paper: TeacherPaper }) {
  const t = useTranslations("instructor.attemptRecord"),
    tRounds = useTranslations("examRounds"),
    locale = useLocale() as Locale;
  const secondsBetween = (from: string, to: string) =>
    Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_SECOND));
  const time = (seconds: number) =>
    seconds < SECONDS_PER_MINUTE
      ? t("awaySeconds", { count: seconds })
      : t("awayMinutes", {
          minutes: Math.floor(seconds / SECONDS_PER_MINUTE),
          seconds: seconds % SECONDS_PER_MINUTE,
        });
  const device = paper.device ? parseClientLabel(paper.device) : null;
  const known = (value: string) => (value === CLIENT_UNKNOWN ? t("unknownClient") : value);
  const rows = [
    { key: "start", label: t("startedAt"), value: formatDateTime(paper.startedAt, locale) },
    { key: "end", label: t("submittedAt"), value: formatDateTime(paper.handedInAt, locale) },
    { key: "taken", label: t("taken"), value: time(secondsBetween(paper.startedAt, paper.handedInAt)) },
    { key: "kind", label: t("submitKind"), value: tRounds(`paper.kinds.${paper.handInKind}`) },
    ...(device
      ? [
          {
            key: "device",
            label: t("device"),
            value: t("clientValue", {
              browser: known(device.browser),
              os: known(device.os),
              type: t(`deviceTypes.${device.deviceType}`),
            }),
          },
        ]
      : []),
    ...(paper.networkAddress ? [{ key: "ip", label: t("ip"), value: paper.networkAddress }] : []),
  ];
  return (
    <details className={FOLD}>
      <summary className={FOLD_TITLE}>{t("title")}</summary>
      <div className="space-y-4 border-t border-border p-4">
        <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
          {rows.map((row) => (
            <div key={row.key} className="min-w-0 rounded-control bg-canvas p-3">
              <dt className="text-xs text-fg-muted">{row.label}</dt>
              <dd className="mt-0.5 text-sm font-medium break-words">{row.value}</dd>
            </div>
          ))}
        </dl>
        {paper.leaves.length ? (
          <div className="min-w-0 space-y-2">
            <h3 className="text-sm font-semibold">{t("timeline")}</h3>
            <ol className="divide-y divide-border rounded-control border border-border">
              {paper.leaves.map((leave, index) => (
                <li
                  key={index}
                  className="grid min-w-0 gap-1 p-3 text-sm sm:grid-cols-[12rem_1fr_auto] sm:gap-3"
                >
                  <span className="text-fg-muted">{formatDateTimeSeconds(leave.leftAt, locale)}</span>
                  <span className="min-w-0 break-words">{tRounds(`paper.leaves.${leave.kind}`)}</span>
                  <span className="font-medium">
                    {leave.returnedAt ? time(secondsBetween(leave.leftAt, leave.returnedAt)) : null}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </div>
    </details>
  );
}
