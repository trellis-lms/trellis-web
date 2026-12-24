"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { ASSIGNMENT_BADGES, ASSIGNMENT_STATUS } from "@/entities/examRounds/examRounds.constants";
import type { AssignmentItem } from "@/entities/examRounds/examRounds.types";
import { canTakeAgain } from "@/entities/examRounds/examRounds.utils";

export function AssignmentStatusBadges({ item }: { item: AssignmentItem }) {
  const t = useTranslations("examRounds.student");
  const status = canTakeAgain(item) ? ASSIGNMENT_STATUS.HANDED_IN : item.status;
  return (
    <>
      <Badge variant={ASSIGNMENT_BADGES[status]} label={t(`status.${status}`)} />
      {item.late ? <Badge variant="warning" label={t("lateBadge")} /> : null}
      {item.restricted ? <Badge variant="error" label={t("restrictedBadge")} /> : null}
    </>
  );
}
