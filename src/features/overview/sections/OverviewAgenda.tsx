"use client";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { OverviewAgendaItem } from "@/entities/overview/overview.types";
import { OVERVIEW_AGENDA_LIMIT } from "@/entities/overview/overview.constants";
import { formatTime } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
export function OverviewAgenda({ items }: { items: OverviewAgendaItem[] }) {
  const t = useTranslations("overview");
  const locale = useLocale();
  const sorted = [...items]
    // Offsets differ between items (+07:00 vs Z), so compare instants, not strings.
    .sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline))
    .slice(0, OVERVIEW_AGENDA_LIMIT);
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-border">
        {sorted.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              className="flex flex-wrap items-center justify-between gap-3 py-4 hover:text-fg-brand"
            >
              <div className="min-w-0 flex-1">
                <p className="mb-1 text-xs font-medium text-fg-brand">
                  {t(`areas.${item.area}`)} · {t(`kinds.${item.kind}`)}
                </p>
                <p className="font-medium break-words">{item.title}</p>
              </div>
              <time dateTime={item.deadline} className="text-sm text-fg-muted">
                {formatTime(item.deadline, locale)}
              </time>
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-4 text-sm text-fg-brand">
        <Link href={LEARNING_ROUTES.learn}>{t("allLearning")}</Link>
        <Link href={STUDIO_ROUTES.studioHome}>{t("allTeaching")}</Link>
      </div>
    </div>
  );
}
