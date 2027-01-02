"use client";
import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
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
import { initialsOf } from "@/shared/lib/initials";
import {
  Award,
  CalendarClock,
  ClipboardCheck,
  FileText,
  Pencil,
  RotateCcw,
  Star,
  Timer,
} from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { IconTile } from "@/ui/primitives/IconTile";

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

/** Learning symbols that float in the band's empty side, as on the home page. */
const BAND_TILES = [
  { icon: Pencil, tile: "bg-tint-amber", place: "right-56 top-4 -rotate-6", size: "size-10", delay: "" },
  {
    icon: ClipboardCheck,
    tile: "bg-tint-mint",
    place: "right-36 bottom-4 rotate-6",
    size: "size-12",
    delay: "stagger-2",
  },
  { icon: Star, tile: "bg-tint-rose", place: "right-24 top-3 -rotate-3", size: "size-9", delay: "stagger-4" },
  { icon: Award, tile: "bg-surface", place: "right-6 top-6 rotate-6", size: "size-14", delay: "stagger-1" },
] as const;

/** The round's name and teacher on a pale brand band, in the same grid and symbols as the home page. */
export function RoundHero({ round }: { round: LinkedRound }) {
  const t = useTranslations("examLink");
  return (
    <header className="relative overflow-hidden border-b border-border bg-info-subtle bg-grid-brand px-5 pt-5 pb-8 md:px-8">
      <ul aria-hidden className="pointer-events-none absolute inset-0 hidden sm:block">
        {BAND_TILES.map(({ icon, tile, place, size, delay }) => (
          <li
            key={place}
            className={cn(
              "absolute grid animate-float place-items-center rounded-card border border-border text-fg-brand",
              tile,
              place,
              size,
              delay,
            )}
          >
            <Icon icon={icon} size="md" />
          </li>
        ))}
      </ul>
      <div className="relative min-w-0 space-y-2 sm:max-w-[60%]">
        <span className="inline-flex rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-fg-brand">
          {t("badge")}
        </span>
        <h1 className="text-3xl font-bold tracking-tight break-words text-fg">{round.name}</h1>
        {round.title === undefined || round.title === round.name ? null : (
          <p className="text-fg-muted">{round.title}</p>
        )}
        {round.teacherName ? (
          <p className="flex items-center gap-2 text-sm text-fg-muted">
            <span
              aria-hidden
              className="grid size-6 place-items-center rounded-full bg-brand text-[0.625rem] font-semibold text-on-brand"
            >
              {initialsOf(round.teacherName)}
            </span>
            {t("teacher", { name: round.teacherName })}
          </p>
        ) : null}
      </div>
    </header>
  );
}

/** When, how long, how often and how much: four tiles in the navigation's colours. */
export function RoundFacts({ round }: { round: LinkedRound }) {
  const t = useTranslations("examLink"),
    locale = useLocale() as Locale;
  const at = (iso: string) => formatDateTime(iso, locale);
  const window =
    round.opensAt && round.closesAt
      ? t("window", { from: at(round.opensAt), to: at(round.closesAt) })
      : round.opensAt
        ? t("fromTime", { time: at(round.opensAt) })
        : round.closesAt
          ? t("untilTime", { time: at(round.closesAt) })
          : t("alwaysOpen");
  const facts = [
    {
      key: "paper",
      icon: FileText,
      tile: "bg-info-subtle",
      value:
        round.maximum === undefined
          ? t("questions", { count: round.questionCount })
          : t("paper", { count: round.questionCount, maximum: round.maximum }),
    },
    {
      key: "duration",
      icon: Timer,
      tile: "bg-tint-amber",
      value: round.durationMinutes ? t("minutes", { count: round.durationMinutes }) : t("untimed"),
    },
    {
      key: "attempts",
      icon: RotateCcw,
      tile: "bg-tint-rose",
      value: round.maxAttempts ? t("attempts", { count: round.maxAttempts }) : t("attemptsOpen"),
    },
    { key: "window", icon: CalendarClock, tile: "bg-tint-mint", value: window },
  ] as const;
  return (
    <dl className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
      {facts.map((fact) => (
        <div key={fact.key} className="flex min-w-0 items-center gap-3">
          <IconTile icon={fact.icon} className={fact.tile} />
          <span className="min-w-0">
            <dt className="text-xs text-fg-muted">{t(`facts.${fact.key}`)}</dt>
            <dd className="text-sm font-semibold break-words">{fact.value}</dd>
          </span>
        </div>
      ))}
    </dl>
  );
}

/**
 * The band across the top, then the round's facts beside the reader's own work, which rises into
 * the band's edge. The panel disappears when there is nothing to do or read in it.
 */
export function LinkLayout({
  round,
  summary,
  panel,
}: {
  round: LinkedRound;
  summary: ReactNode;
  panel: ReactNode;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-card border border-border bg-surface">
      <RoundHero round={round} />
      <div className="flex min-w-0 flex-col gap-6 p-5 md:px-8 lg:flex-row lg:items-start lg:gap-8">
        <div className="flex min-w-0 flex-1 flex-col gap-6 lg:pt-2">{summary}</div>
        <aside className="relative min-w-0 empty:hidden lg:-mt-10 lg:w-80 lg:shrink-0">{panel}</aside>
      </div>
    </div>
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
