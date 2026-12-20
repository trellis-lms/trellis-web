"use client";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { Link, getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { ChevronRight, Clapperboard, FileText } from "@/ui/icons/lucide";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { tileTone } from "@/features/learning/shared/tileTone";
import {
  LEARNER_ROUND_KINDS as KIND,
  LEARNER_ROUND_STATUSES as STATUS,
} from "@/entities/learning/assessment/learnerRounds.constants";
import type { LearnerResult, LearnerRound } from "@/entities/learning/assessment/learnerRounds.selectors";

const STATUS_BADGES = {
  [STATUS.TO_DO]: "info",
  [STATUS.IN_PROGRESS]: "info",
  [STATUS.UPCOMING]: "neutral",
  [STATUS.HANDED_IN]: "neutral",
  [STATUS.MISSED]: "warning",
} as const;

/** One round given to the student: what it is, when it is due, and where they stand. */
export function LearnerRoundRow({
  round,
  result,
  hideClass = false,
}: {
  round: LearnerRound;
  /** The student's hand-in for this round; its score shows once the teacher publishes it. */
  result?: LearnerResult | undefined;
  /** Inside a class page the class name repeats the heading, so it is left out. */
  hideClass?: boolean;
}) {
  const t = useTranslations("learnerRounds.round"),
    locale = useLocale() as Locale;
  const linkBack = useReturnLink();
  const at = (iso: string) => formatDateTime(iso, locale);
  const isVideo = round.kind === KIND.VIDEO;
  const timing =
    round.status === STATUS.HANDED_IN && round.submittedAt
      ? t(isVideo ? "completedAt" : "handedInAt", { date: at(round.submittedAt) })
      : round.status === STATUS.UPCOMING
        ? round.opensAt
          ? t("opensAt", { date: at(round.opensAt) })
          : t("notScheduled")
        : round.status === STATUS.MISSED
          ? round.closesAt
            ? t("closedAt", { date: at(round.closesAt) })
            : t("closed")
          : round.dueAt
            ? t("dueAt", { date: at(round.dueAt) })
            : round.closesAt
              ? t("closesAt", { date: at(round.closesAt) })
              : t("noDeadline");
  const href = isVideo
    ? LEARNING_ROUTES.videoAssignment(round.id)
    : round.attemptId && round.status === STATUS.HANDED_IN
      ? linkBack(LEARNING_ROUTES.result(round.attemptId))
      : linkBack(LEARNING_ROUTES.assignment(round.id));
  const scored = result?.score !== undefined && result.maximum !== undefined;
  return (
    <li>
      <Link
        href={href}
        onClick={(event) => {
          // The lesson page sends the player's security policy, which a client-side navigation would
          // not pick up (see VIDEO_LESSON_PATH), so a plain click loads a new document.
          if (!isVideo || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
          event.preventDefault();
          window.location.assign(getPathname({ href, locale }));
        }}
        className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover sm:grid-cols-[auto_minmax(0,1fr)_12rem_8rem_auto]"
      >
        <span
          aria-hidden="true"
          className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tileTone(round.examTitle)}`}
        >
          <Icon icon={isVideo ? Clapperboard : FileText} size="sm" />
        </span>
        <span className="min-w-0 space-y-1">
          <span className="block font-semibold break-words">{round.name}</span>
          <span className="block text-xs break-words text-fg-muted">
            {round.className && !hideClass ? `${round.className} · ` : ""}
            {round.examTitle}
          </span>
        </span>
        <span className="col-start-2 text-xs text-fg-muted sm:col-start-auto">{timing}</span>
        <span className="col-start-2 sm:col-start-auto">
          {scored ? (
            <span className={`text-base font-semibold ${scoreTone(result.score ?? 0, result.maximum ?? 0)}`}>
              {t("score", { score: result.score ?? 0, maximum: result.maximum ?? 0 })}
            </span>
          ) : isVideo && round.status === STATUS.HANDED_IN ? (
            <Badge variant="success" label={t("completed")} />
          ) : round.status === STATUS.HANDED_IN ? (
            <Badge variant="warning" label={t("waiting")} />
          ) : (
            <Badge variant={STATUS_BADGES[round.status]} label={t(`status.${round.status}`)} />
          )}
        </span>
        <span className="hidden sm:block">
          <Icon icon={ChevronRight} size="sm" color="secondary" />
        </span>
      </Link>
    </li>
  );
}
