"use client";
import { useLocale, useTranslations } from "next-intl";
import type { ReviewAttempt } from "@/entities/instructor/assessmentReview/assessmentReview.types";
import { attemptIntegrity } from "@/entities/learning/assessment/attemptIntegrity.selectors";
import { SUBMIT_KINDS } from "@/entities/learning/assessment/assessmentRuntime.constants";
import { CLIENT_UNKNOWN, type ClientLabel } from "@/shared/lib/clientLabel";
import { formatDateTime, formatDateTimeSeconds } from "@/shared/lib/format";

const SECONDS_PER_MINUTE = 60;
const MS_PER_SECOND = 1000;

/** How the paper was taken, for the teacher: when, from what, and every time the taker left it. */
export function AttemptRecordSection({
  attempt,
  isTitleHidden = false,
  isFlat = false,
}: {
  attempt: ReviewAttempt;
  /** For a place that already carries the title, such as the summary of a disclosure. */
  isTitleHidden?: boolean;
  /** Inside a container that already draws the card. */
  isFlat?: boolean;
}) {
  const t = useTranslations("instructor.attemptRecord"),
    locale = useLocale();
  // Papers from before this record existed have nothing to show.
  if (!attempt.clientStart && !attempt.networkStart) return null;
  const flags = attemptIntegrity(attempt),
    events = attempt.integrityEvents ?? [];
  const away = (seconds: number) =>
    seconds < SECONDS_PER_MINUTE
      ? t("awaySeconds", { count: seconds })
      : t("awayMinutes", {
          minutes: Math.floor(seconds / SECONDS_PER_MINUTE),
          seconds: seconds % SECONDS_PER_MINUTE,
        });
  const client = (label: ClientLabel) =>
    t("clientValue", {
      browser: label.browser === CLIENT_UNKNOWN ? t("unknownClient") : label.browser,
      os: label.os === CLIENT_UNKNOWN ? t("unknownClient") : label.os,
      type: t(`deviceTypes.${label.deviceType}`),
    });
  const takenSeconds =
    attempt.startedAt && attempt.submittedAt
      ? Math.round((Date.parse(attempt.submittedAt) - Date.parse(attempt.startedAt)) / MS_PER_SECOND)
      : 0;
  const rows: { key: string; label: string; value: string }[] = [
    {
      key: "start",
      label: t("startedAt"),
      value: attempt.startedAt ? formatDateTime(attempt.startedAt, locale) : "—",
    },
    {
      key: "end",
      label: t("submittedAt"),
      value: attempt.submittedAt ? formatDateTime(attempt.submittedAt, locale) : "—",
    },
    { key: "taken", label: t("taken"), value: takenSeconds > 0 ? away(takenSeconds) : "—" },
    {
      key: "kind",
      label: t("submitKind"),
      value: t(`submitKinds.${attempt.submitKind ?? SUBMIT_KINDS.MANUAL}`),
    },
    ...(attempt.clientStart
      ? [{ key: "device", label: t("device"), value: client(attempt.clientStart) }]
      : []),
    ...(flags.deviceChanged && attempt.clientEnd
      ? [{ key: "deviceEnd", label: t("deviceAtSubmit"), value: client(attempt.clientEnd) }]
      : []),
    ...(attempt.networkStart
      ? [
          {
            key: "ip",
            label: t("ip"),
            value: flags.networkChanged
              ? t("ipChanged", { ip: attempt.networkStart.ipMasked })
              : attempt.networkStart.ipMasked,
          },
        ]
      : []),
    {
      key: "left",
      label: t("leftTitle"),
      value: flags.leftCount
        ? t("leftValue", { count: flags.leftCount, time: away(flags.secondsAway) })
        : t("leftNone"),
    },
  ];
  return (
    <section
      className={`min-w-0 space-y-4 p-5 ${isFlat ? "" : "rounded-card border border-border bg-surface"}`}
    >
      {isTitleHidden ? null : <h2 className="text-lg font-semibold">{t("title")}</h2>}
      <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.key} className="min-w-0 rounded-control bg-canvas p-3">
            <dt className="text-xs text-fg-muted">{row.label}</dt>
            <dd className="mt-0.5 text-sm font-medium break-words">{row.value}</dd>
          </div>
        ))}
      </dl>
      {events.length ? (
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-semibold">{t("timeline")}</h3>
          <ol className="divide-y divide-border rounded-control border border-border">
            {events.map((event) => (
              <li
                key={event.id}
                className="grid min-w-0 gap-1 p-3 text-sm sm:grid-cols-[12rem_1fr_auto] sm:gap-3"
              >
                <span className="text-fg-muted">{formatDateTimeSeconds(event.leftAt, locale)}</span>
                <span className="min-w-0 break-words">{t(`kinds.${event.kind}`)}</span>
                <span className="font-medium">{away(event.secondsAway)}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
