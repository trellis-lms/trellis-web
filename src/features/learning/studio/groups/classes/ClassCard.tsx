"use client";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatTimeAgo } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import type { TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { tileTone } from "@/features/learning/shared/tileTone";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import type { ClassInsights } from "./classInsights.utils";

const AVATAR_STACK = 4;
/** Both always show, so cards side by side line up. */
const RATES = ["submissionRate", "videoRate"] as const;
const PERCENT = 100;

/** A class on the list: who is in it, what it was given, and how it is doing. */
export function ClassCard({ group, insights }: { group: TeachingCohort; insights: ClassInsights }) {
  const t = useTranslations("teaching.classes"),
    tStatNotes = useTranslations("instructor.management.statNotes"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview();
  const shown = group.members.slice(0, AVATAR_STACK);
  const average = insights.share === null ? null : insights.share * GRADE_SCALE;
  return (
    <Link
      href={STUDIO_ROUTES.studioCohort(group.id)}
      className="group flex h-full min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 transition-colors duration-fast hover:border-border-strong"
    >
      <span className="flex min-w-0 items-start gap-3">
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-control text-sm font-semibold ${tileTone(group.id)}`}
        >
          {group.name.slice(0, 2).toLocaleUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words group-hover:underline">{group.name}</span>
          <span className="mt-1 line-clamp-2 block text-xs text-fg-muted">
            {group.personal.description || t("noDescription")}
          </span>
        </span>
      </span>

      <span className="flex flex-wrap gap-2">
        {group.personal.archived ? <Badge variant="warning" label={t("archived")} /> : null}
        {insights.live ? <Badge variant="success" label={t("liveRounds", { count: insights.live })} /> : null}
      </span>

      <span className="grid grid-cols-3 gap-2 rounded-control bg-surface-sunken p-3 text-center">
        <span>
          <span className="block text-lg leading-tight font-semibold">{group.members.length}</span>
          <span className="block text-xs text-fg-muted">{t("stats.students")}</span>
        </span>
        <span>
          <span className="block text-lg leading-tight font-semibold">{insights.rounds.length}</span>
          <span className="block text-xs text-fg-muted">{t("stats.rounds")}</span>
        </span>
        <span>
          <span
            className={`block text-lg leading-tight font-semibold ${average === null ? "text-fg-muted" : scoreTone(average, GRADE_SCALE)}`}
          >
            {average === null ? "—" : t("gradeValue", { score: average })}
          </span>
          <span className="block text-xs text-fg-muted">{t("stats.average")}</span>
          {average === null ? null : (
            <span className="block text-xs text-fg-muted">{tStatNotes("average")}</span>
          )}
        </span>
      </span>

      <span className="mt-auto space-y-2">
        {RATES.map((key) => {
          const share = insights[key];
          return (
            <span key={key} className="block space-y-1">
              <span className="flex justify-between text-xs text-fg-muted">
                <span>{t(`stats.${key}`)}</span>
                {share === null ? (
                  <span>{t("notGiven")}</span>
                ) : (
                  <span className="font-medium text-fg">
                    {t("percent", { value: Math.round(share * PERCENT) })}
                  </span>
                )}
              </span>
              <ProgressBar
                label={t(`stats.${key}`)}
                isLabelHidden
                value={(share ?? 0) * PERCENT}
                variant={share === 1 ? "success" : "accent"}
              />
            </span>
          );
        })}
        <span className="flex min-w-0 items-center justify-between gap-2">
          <span className="flex items-center gap-1">
            {shown.map((member) => (
              <Avatar key={member.id} name={member.name} size="sm" />
            ))}
            {group.members.length > shown.length ? (
              <span className="px-1 text-xs text-fg-muted">
                {t("more", { count: group.members.length - shown.length })}
              </span>
            ) : null}
          </span>
          <span className="truncate text-xs text-fg-muted">
            {insights.pending
              ? t("pendingPapers", { count: insights.pending })
              : insights.lastActivity
                ? t("lastActivity", {
                    time: formatTimeAgo(insights.lastActivity, locale, new Date(preview.classNow)),
                  })
                : null}
          </span>
        </span>
      </span>
    </Link>
  );
}
