"use client";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import type { TeacherHomeRound } from "@/entities/learning/home/home.types";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { ChevronRight } from "@/ui/icons/lucide";
import { RoundStateBadge } from "../sessions/live/RoundStateBadge";

/** One round that needs the teacher: its state, when it runs, how many handed in and how they did. */
export function TeacherHomeRoundRow({ round }: { round: TeacherHomeRound }) {
  const t = useTranslations("instructor.exams"),
    tStatNotes = useTranslations("instructor.management.statNotes"),
    locale = useLocale() as Locale;
  const { opensAt, closesAt, averageShare } = round;
  const submitted = round.submitted ?? 0,
    participants = round.participants ?? 0;
  return (
    <li>
      <Link
        href={STUDIO_ROUTES.studioSession(round.id)}
        className="grid min-w-0 gap-3 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[minmax(0,1fr)_12rem_6rem_auto] sm:items-center"
      >
        <span className="min-w-0 space-y-1">
          <span className="flex flex-wrap items-center gap-2">
            <RoundStateBadge state={round.state} />
            <span className="font-semibold break-words">{round.name}</span>
          </span>
          <span className="block text-xs break-words text-fg-muted">
            {[
              round.examTitle === round.name ? "" : round.examTitle,
              formatList(round.classNames, locale),
              opensAt || closesAt
                ? t("window", {
                    opens: opensAt ? formatDateTime(opensAt, locale) : "…",
                    closes: closesAt ? formatDateTime(closesAt, locale) : "…",
                  })
                : t("noWindow"),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        <span className="space-y-1">
          <span className="block text-xs text-fg-muted">
            {t("handedIn", { submitted, total: participants })}
          </span>
          <ProgressBar
            label={t("progressLabel")}
            isLabelHidden
            value={submitted}
            max={Math.max(participants, 1)}
            variant={participants && submitted === participants ? "success" : "accent"}
          />
        </span>
        <span className="text-sm">
          {averageShare === undefined ? (
            <span className="text-fg-muted">{t("noAverage")}</span>
          ) : (
            <>
              <PaperScore score={averageShare * round.totalPoints} maximum={round.totalPoints} />
              <span className="block text-xs text-fg-muted">{tStatNotes("average")}</span>
            </>
          )}
          {round.toGrade ? (
            <span className="block text-xs text-warning">{t("pendingCount", { count: round.toGrade })}</span>
          ) : round.ready ? (
            <span className="block text-xs text-success">{t("readyCount", { count: round.ready })}</span>
          ) : null}
        </span>
        <span className="hidden sm:block">
          <Icon icon={ChevronRight} size="sm" color="secondary" />
        </span>
      </Link>
    </li>
  );
}
