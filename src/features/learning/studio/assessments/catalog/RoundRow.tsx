"use client";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { ChevronRight } from "@/ui/icons/lucide";
import { SESSION_STATE_BADGES } from "../../sessions/hub/SessionRail";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import type { RoundSummary } from "./examCatalog.utils";

/** One round of an exam in a list: its state, when it runs, how many handed in and how they did. */
export function RoundRow({ round, examTitle }: { round: RoundSummary; examTitle?: string }) {
  const t = useTranslations("instructor.exams"),
    tSessions = useTranslations("instructor.sessions"),
    tStatNotes = useTranslations("instructor.management.statNotes"),
    locale = useLocale() as Locale;
  const { session, progress } = round;
  const { opensAt, closesAt } = session.settings;
  return (
    <li>
      <Link
        href={STUDIO_ROUTES.studioSession(session.id)}
        className="grid min-w-0 gap-3 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[minmax(0,1fr)_12rem_6rem_auto] sm:items-center"
      >
        <span className="min-w-0 space-y-1">
          <span className="flex flex-wrap items-center gap-2">
            <Badge
              variant={SESSION_STATE_BADGES[session.state]}
              label={tSessions(`states.${session.state}`)}
            />
            <span className="font-semibold break-words">{session.settings.name}</span>
          </span>
          <span className="block text-xs text-fg-muted">
            {examTitle && examTitle !== session.settings.name ? `${examTitle} · ` : ""}
            {opensAt || closesAt
              ? t("window", {
                  opens: opensAt ? formatDateTime(opensAt, locale) : "…",
                  closes: closesAt ? formatDateTime(closesAt, locale) : "…",
                })
              : t("noWindow")}
          </span>
        </span>
        <span className="space-y-1">
          <span className="block text-xs text-fg-muted">
            {t("handedIn", { submitted: progress.submitted, total: progress.participants })}
          </span>
          <ProgressBar
            label={t("progressLabel")}
            isLabelHidden
            value={progress.submitted}
            max={Math.max(progress.participants, 1)}
            variant={
              progress.participants && progress.submitted === progress.participants ? "success" : "accent"
            }
          />
        </span>
        <span className="text-sm">
          {progress.average === null ? (
            <span className="text-fg-muted">{t("noAverage")}</span>
          ) : (
            <span className={`font-semibold ${scoreTone(progress.average, progress.maximum)}`}>
              {t("average", { score: progress.average, maximum: progress.maximum })}
              <span className="block text-xs font-normal text-fg-muted">{tStatNotes("average")}</span>
            </span>
          )}
          {progress.pending ? (
            <span className="block text-xs text-warning">
              {t("pendingCount", { count: progress.pending })}
            </span>
          ) : progress.ready ? (
            <span className="block text-xs text-success">{t("readyCount", { count: progress.ready })}</span>
          ) : null}
        </span>
        <span className="hidden sm:block">
          <Icon icon={ChevronRight} size="sm" color="secondary" />
        </span>
      </Link>
    </li>
  );
}
