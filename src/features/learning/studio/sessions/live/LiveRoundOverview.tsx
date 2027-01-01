"use client";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import type { RoundView } from "@/entities/examRounds/examRounds.types";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { LiveRoundParticipants } from "./LiveRoundParticipants";
import { useAudienceLabel } from "./useAudienceLabel";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { RowsSkeleton } from "@/ui/loading/SkeletonBlocks";

// Only a timed round locks devices, so the section loads for those.
const RoundDevices = dynamic(
  () => import("@/features/examDevices/shared/RoundDevices").then((module) => module.RoundDevices),
  {
    loading: () => (
      <LoadingRegion>
        <RowsSkeleton count={2} />
      </LoadingRegion>
    ),
  },
);

/** The round's facts and the students it reaches. */
export function LiveRoundOverview({ round }: { round: RoundView }) {
  const t = useTranslations("examRounds"),
    locale = useLocale() as Locale,
    audienceLabel = useAudienceLabel();
  const { settings } = round;
  const at = (iso: string | undefined, fallback: string) => (iso ? formatDateTime(iso, locale) : fallback);
  const facts = [
    { key: "opens", value: at(settings.opensAt ?? round.publishedAt, t("round.opensNow")) },
    // Closed by hand, a round ended before the time it was set to.
    { key: "closes", value: at(round.closedAt ?? settings.closesAt, t("common.notSet")) },
    { key: "due", value: at(settings.dueAt, t("common.notSet")) },
    {
      key: "duration",
      value: settings.durationMinutes
        ? t("common.minutes", { count: settings.durationMinutes })
        : t("common.unlimited"),
    },
    {
      key: "attempts",
      value: settings.maxAttempts
        ? t("common.attempts", { count: settings.maxAttempts })
        : t("common.unlimited"),
    },
    {
      key: "students",
      value: [
        t("list.students", { count: round.participantCount ?? 0 }),
        audienceLabel({ audience: settings.audience, classes: round.classes }),
      ]
        .filter(Boolean)
        .join(" · "),
    },
    { key: "started", value: t("list.students", { count: round.startedCount ?? 0 }) },
    {
      key: "paper",
      value: t("common.paper", { count: round.exam.questionCount ?? 0, points: round.exam.totalPoints }),
    },
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <dl className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.key} className="min-w-0 rounded-card border border-border bg-surface p-4">
            <dt className="text-xs text-fg-muted">{t(`round.facts.${fact.key}`)}</dt>
            <dd className="mt-1 text-sm font-semibold break-words">{fact.value}</dd>
          </div>
        ))}
      </dl>
      <LiveRoundParticipants round={round} />
      {round.settings.durationMinutes ? <RoundDevices roundId={round.id} /> : null}
    </div>
  );
}
