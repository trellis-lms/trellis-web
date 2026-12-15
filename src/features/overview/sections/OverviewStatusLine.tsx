"use client";
import { useLocale, useTranslations } from "next-intl";
import { formatDate } from "@/shared/lib/format";
import type { Overview } from "@/entities/overview/overview.types";
export function OverviewStatusLine({ overview }: { overview: Overview }) {
  const t = useTranslations("overview");
  const locale = useLocale();
  return (
    <div className="space-y-2">
      <p className="text-sm text-fg-muted">{formatDate(overview.date, locale)}</p>
      <p className="text-xl font-medium">
        {t("statusLine", {
          // The agenda is what the user sees below, so the headline count comes from the same list.
          total: overview.agenda.length,
          due: overview.learning.due,
          grading: overview.teaching.grading,
        })}
      </p>
    </div>
  );
}
