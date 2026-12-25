"use client";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { EXAM_LINK_AVAILABILITY as AVAILABILITY } from "@/entities/learning/assessment/examLink.constants";
import type { ExamLinkAvailability } from "@/entities/learning/assessment/examLink.types";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { formatDateTime } from "@/shared/lib/format";
import { CalendarClock, Clock, FileText, RotateCcw, Timer } from "@/ui/icons/lucide";

/** What anyone with the link reads about the round. */
export type LinkedRound = {
  name: string;
  title?: string | undefined;
  teacherName: string | undefined;
  availability: ExamLinkAvailability;
  opensAt?: string | null | undefined;
  closesAt?: string | null | undefined;
  durationMinutes?: number | null | undefined;
  maxAttempts?: number | null | undefined;
  questionCount: number;
  maximum?: number | undefined;
};

export function ExamLinkNotFound() {
  const t = useTranslations("examLink");
  return (
    <EmptyState
      title={t("notFoundTitle")}
      description={t("notFoundNote")}
      actions={<Button variant="secondary" label={t("home")} href={SITE_ROUTES.home} />}
    />
  );
}

const BANNER_STATUS = "info";

/** The round's own teacher looks at the page; nothing is recorded for them. */
export function OwnerPreviewBanner({ roundId }: { roundId: string }) {
  const t = useTranslations("examLink");
  return (
    <Banner
      status={BANNER_STATUS}
      title={t("ownerPreviewTitle")}
      description={t("ownerPreviewNote")}
      endContent={
        <Button
          variant="secondary"
          size="sm"
          label={t("ownerPreviewOpen")}
          href={STUDIO_ROUTES.studioSession(roundId)}
        />
      }
    />
  );
}

export function RoundHeader({ round }: { round: LinkedRound }) {
  const t = useTranslations("examLink"),
    locale = useLocale() as Locale;
  const at = (iso: string) => formatDateTime(iso, locale);
  const facts = [
    {
      key: "opens",
      icon: CalendarClock,
      value: round.opensAt ? at(round.opensAt) : t("anytime"),
    },
    { key: "closes", icon: Clock, value: round.closesAt ? at(round.closesAt) : t("neverCloses") },
    {
      key: "duration",
      icon: Timer,
      value: round.durationMinutes ? t("minutes", { count: round.durationMinutes }) : t("untimed"),
    },
    {
      key: "attempts",
      icon: RotateCcw,
      value: round.maxAttempts ? t("attempts", { count: round.maxAttempts }) : t("attemptsOpen"),
    },
    {
      key: "paper",
      icon: FileText,
      value:
        round.maximum === undefined
          ? t("questions", { count: round.questionCount })
          : t("paper", { count: round.questionCount, maximum: round.maximum }),
    },
  ] as const;
  return (
    <header className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-5">
      <div className="min-w-0 space-y-2">
        <Badge variant="neutral" label={t("badge")} />
        <h1 className="text-2xl font-semibold break-words">{round.name}</h1>
        {round.title === undefined || round.title === round.name ? null : (
          <p className="text-sm text-fg-muted">{round.title}</p>
        )}
        {round.teacherName ? (
          <p className="text-xs text-fg-muted">{t("teacher", { name: round.teacherName })}</p>
        ) : null}
      </div>
      <dl className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        {facts.map((fact) => (
          <div key={fact.key} className="flex min-w-0 items-start gap-3 rounded-control bg-canvas p-3">
            <Icon icon={fact.icon} size="sm" color="secondary" />
            <span className="min-w-0">
              <dt className="text-xs text-fg-muted">{t(`facts.${fact.key}`)}</dt>
              <dd className="mt-0.5 text-sm font-semibold break-words">{fact.value}</dd>
            </span>
          </div>
        ))}
      </dl>
    </header>
  );
}

export function AvailabilityNote({ round, seated }: { round: LinkedRound; seated: boolean }) {
  const t = useTranslations("examLink"),
    locale = useLocale() as Locale;
  if (round.availability === AVAILABILITY.OPEN) return null;
  const notYet = round.availability === AVAILABILITY.NOT_YET;
  const time = notYet ? round.opensAt : round.closesAt;
  return (
    <section role="status" className="rounded-card border border-border bg-info-subtle p-4">
      <h2 className="font-semibold">{t(notYet ? "notYetTitle" : "closedTitle")}</h2>
      <p className="mt-1 text-sm text-fg-muted">
        {time
          ? t(notYet ? "notYetAt" : "closedAt", { time: formatDateTime(time, locale) })
          : t(notYet ? "notYetNote" : "closedNote")}
        {seated ? ` ${t("yourResult")}` : ""}
      </p>
    </section>
  );
}
