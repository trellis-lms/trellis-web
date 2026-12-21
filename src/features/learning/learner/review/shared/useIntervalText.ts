"use client";

import { useTranslations } from "next-intl";
import { intervalLabel } from "@/entities/learning/review/review.selectors";

/** An interval in milliseconds as a phrase in the viewer's language: "10 phút", "3 ngày", "2 tháng". */
export function useIntervalText(): (ms: number) => string {
  const t = useTranslations("learnerReview.session.intervals");
  return (ms) => {
    const label = intervalLabel(ms);
    return t(label.unit, { count: label.value });
  };
}
