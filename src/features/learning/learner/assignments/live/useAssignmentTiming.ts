"use client";
import { useLocale, useTranslations } from "next-intl";
import { ASSIGNMENT_KINDS, ASSIGNMENT_STATUS } from "@/entities/examRounds/examRounds.constants";
import type { AssignmentItem } from "@/entities/examRounds/examRounds.types";
import { closingTimeOf, isOver } from "@/entities/examRounds/examRounds.utils";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";

/** The one date that matters for where an assignment stands, in the viewer's time zone. */
export function useAssignmentTiming() {
  const t = useTranslations("examRounds.student"),
    locale = useLocale() as Locale;
  return (item: AssignmentItem) => {
    const date = (iso: string) => ({ date: formatDateTime(iso, locale) });
    if (item.status === ASSIGNMENT_STATUS.UPCOMING && item.opensAt) return t("opensAt", date(item.opensAt));
    const closesAt = closingTimeOf(item);
    // Handed in while the round is still open: its closing is still ahead.
    if (isOver(item))
      return !closesAt
        ? item.lastHandedInAt
          ? t(item.kind === ASSIGNMENT_KINDS.VIDEO ? "finishedAt" : "handedInAt", date(item.lastHandedInAt))
          : t("closed")
        : Date.parse(closesAt) > Date.now()
          ? t("closesAt", date(closesAt))
          : t("closedAt", date(closesAt));
    if (item.dueAt) return t("dueAt", date(item.dueAt));
    return closesAt ? t("closesAt", date(closesAt)) : t("noDeadline");
  };
}
