"use client";

import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { FEEDBACK_KINDS, FEEDBACK_STATES } from "@/entities/feedback/feedback.constants";
import type { FeedbackFilters, FeedbackKind, FeedbackState } from "@/entities/feedback/feedback.types";

const ALL = "all";

/** In a row from `sm` up, stacked with visible labels in the phone dialog. */
export function FeedbackFilterFields({
  filters,
  onChange,
  isLabelHidden = false,
}: {
  filters: FeedbackFilters;
  onChange: (changes: FeedbackFilters) => void;
  isLabelHidden?: boolean;
}) {
  const t = useTranslations("feedback");
  return (
    <>
      <Selector
        label={t("admin.kind")}
        isLabelHidden={isLabelHidden}
        size={isLabelHidden ? "sm" : undefined}
        value={filters.kind ?? ALL}
        options={[
          { value: ALL, label: t("admin.allKinds") },
          ...Object.values(FEEDBACK_KINDS).map((value) => ({ value, label: t(`kinds.${value}`) })),
        ]}
        onChange={(value) => onChange({ kind: value === ALL ? undefined : (value as FeedbackKind) })}
      />
      <Selector
        label={t("admin.state")}
        isLabelHidden={isLabelHidden}
        size={isLabelHidden ? "sm" : undefined}
        value={filters.state ?? ALL}
        options={[
          { value: ALL, label: t("admin.allStates") },
          ...Object.values(FEEDBACK_STATES).map((value) => ({ value, label: t(`states.${value}`) })),
        ]}
        onChange={(value) => onChange({ state: value === ALL ? undefined : (value as FeedbackState) })}
      />
    </>
  );
}
