"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { DEVICE_EVENT_KINDS, LOCK_STATES } from "@/entities/examDevices/examDevices.constants";
import type { DeviceEvent, DeviceEventKind, ExamLock } from "@/entities/examDevices/examDevices.types";
import type { Locale } from "@/i18n/routing";
import { formatDateTime, formatList } from "@/shared/lib/format";

const KIND_BADGES = {
  [DEVICE_EVENT_KINDS.DEVICE_IN_USE]: "error",
  [DEVICE_EVENT_KINDS.MISMATCH]: "warning",
  [DEVICE_EVENT_KINDS.SESSION_REBOUND]: "neutral",
  [DEVICE_EVENT_KINDS.RECOVERY_GRANTED]: "info",
  [DEVICE_EVENT_KINDS.RECOVERED]: "success",
} as const satisfies Record<DeviceEventKind, string>;

const CARD =
  "flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4 sm:flex-row sm:items-start sm:justify-between";

/** Who and where, the same on both lists. */
function Seat({ row }: { row: ExamLock | DeviceEvent }) {
  const t = useTranslations("examRounds.devices");
  const locale = useLocale() as Locale;
  return (
    <>
      <p className="text-sm font-medium break-words text-fg">
        {row.personName || t("unknownPerson")}
        {row.guest ? <span className="font-normal text-fg-muted"> · {t("guest")}</span> : null}
      </p>
      <p className="text-xs break-words text-fg-muted">
        {[row.roundName, row.classNames.length ? formatList(row.classNames, locale) : null]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </>
  );
}

export function LockCard({
  lock,
  sessionsHref,
  onRecover,
}: {
  lock: ExamLock;
  /** The person's sign-ins, for a viewer who may open them. */
  sessionsHref?: string | undefined;
  onRecover?: (() => void) | undefined;
}) {
  const t = useTranslations("examRounds.devices");
  const locale = useLocale() as Locale;
  return (
    <li className={CARD}>
      <div className="flex min-w-0 flex-col items-start gap-1">
        <Badge
          variant={lock.state === LOCK_STATES.LOCKED ? "neutral" : "info"}
          label={t(`states.${lock.state}`)}
        />
        <Seat row={lock} />
        <p className="text-xs text-fg-muted">
          {t("startedAt", { date: formatDateTime(lock.startedAt, locale) })}
        </p>
        <p className="text-xs text-fg-muted">
          {t("deadlineAt", { date: formatDateTime(lock.deadlineAt, locale) })}
        </p>
      </div>
      {sessionsHref || onRecover ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {sessionsHref ? (
            <Button size="sm" variant="ghost" label={t("sessions")} href={sessionsHref} />
          ) : null}
          {onRecover ? (
            <Button size="sm" variant="secondary" label={t("recover")} onClick={onRecover} />
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

export function EventCard({ event }: { event: DeviceEvent }) {
  const t = useTranslations("examRounds.devices");
  const locale = useLocale() as Locale;
  return (
    <li className={CARD}>
      <div className="flex min-w-0 flex-col items-start gap-1">
        <Badge variant={KIND_BADGES[event.kind]} label={t(`kinds.${event.kind}`)} />
        <Seat row={event} />
        <p className="text-xs text-fg-muted">{formatDateTime(event.at, locale)}</p>
        {event.actorName ? (
          <p className="text-xs break-words text-fg-muted">{t("grantedBy", { name: event.actorName })}</p>
        ) : null}
        {event.reason ? (
          <p className="text-xs break-words text-fg-muted">{t("reason", { reason: event.reason })}</p>
        ) : null}
      </div>
    </li>
  );
}
