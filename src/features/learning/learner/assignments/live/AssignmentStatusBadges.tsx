"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { ASSIGNMENT_BADGES } from "@/entities/examRounds/examRounds.constants";
import type { AssignmentItem } from "@/entities/examRounds/examRounds.types";

export function AssignmentStatusBadges({ item }: { item: AssignmentItem }) {
  const t = useTranslations("examRounds.student");
  return (
    <>
      <Badge variant={ASSIGNMENT_BADGES[item.status]} label={t(`status.${item.status}`)} />
      {item.restricted ? <Badge variant="error" label={t("restrictedBadge")} /> : null}
    </>
  );
}
