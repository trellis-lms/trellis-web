"use client";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { ASSIGNMENT_KINDS } from "@/entities/examRounds/examRounds.constants";
import type { AssignmentItem } from "@/entities/examRounds/examRounds.types";
import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { Link } from "@/i18n/navigation";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { ChevronRight } from "@/ui/icons/lucide";
import { AssignmentStatusBadges } from "./AssignmentStatusBadges";
import { useAssignmentTiming } from "./useAssignmentTiming";

/** One assignment in a list: its state, what it is, the date that matters and the score once given. */
export function AssignmentRow({ item }: { item: AssignmentItem }) {
  const t = useTranslations("examRounds.student"),
    timing = useAssignmentTiming(),
    tClosed = useTranslations("shell.closed"),
    { onLinkClick } = useOpenDocument();
  const isVideo = item.kind === ASSIGNMENT_KINDS.VIDEO;
  const href = isVideo ? LEARNING_ROUTES.videoAssignment(item.id) : LEARNING_ROUTES.assignment(item.id);
  // Listed and counted by the server even while its screen is switched off: said, not linked.
  const isOpen = useIsRouteOpen(href);
  const body = (
    <>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="flex flex-wrap items-center gap-2">
          <AssignmentStatusBadges item={item} />
        </span>
        <span className="block font-semibold break-words">{item.name}</span>
        <span className="block text-xs break-words text-fg-muted">
          {[t(`kinds.${item.kind}`), item.className, timing(item)].filter(Boolean).join(" · ")}
        </span>
        {isOpen ? null : (
          <span className="block text-xs break-words text-fg-muted">{tClosed("videoTranscripts")}</span>
        )}
      </span>
      {item.score !== undefined && item.maxScore !== undefined ? (
        <PaperScore score={item.score} maximum={item.maxScore} className="shrink-0 text-sm" />
      ) : null}
      {isOpen ? <Icon icon={ChevronRight} size="sm" color="secondary" /> : null}
    </>
  );
  const rowClass = "flex min-w-0 items-center gap-3 px-4 py-4";
  if (!isOpen) return <div className={rowClass}>{body}</div>;
  return (
    <Link
      href={href}
      onClick={isVideo ? onLinkClick(href) : undefined}
      className={`${rowClass} transition-colors duration-fast hover:bg-surface-hover`}
    >
      {body}
    </Link>
  );
}
