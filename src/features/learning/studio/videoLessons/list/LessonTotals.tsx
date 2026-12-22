"use client";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import {
  LESSON_FILTER_ALL,
  LESSON_FILTER_OVERDUE,
  LESSON_STATUSES,
  type LessonListItem,
  type LessonStatusFilter,
} from "@/entities/instructor/videoLessons/videoLessons.list";
import { CalendarClock, CircleAlert, CircleCheck, Clapperboard } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

const PERCENT = 100;
const TILE_CLASS =
  "flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4 text-left";

/** Totals over every lesson. Each tile that names a set of lessons also filters the list to it. */
export function LessonTotals({
  items,
  status,
  onStatus,
}: {
  items: readonly LessonListItem[];
  status: LessonStatusFilter;
  onStatus: (status: LessonStatusFilter) => void;
}) {
  const t = useTranslations("videoLessons.list");
  const sum = (pick: (item: LessonListItem) => number) =>
    items.reduce((total, item) => total + pick(item), 0);
  const students = sum((item) => item.figures.students);
  const completed = sum((item) => item.figures.completed);
  const tiles = [
    {
      key: "lessons",
      icon: Clapperboard,
      tone: "bg-info-subtle",
      value: String(items.length),
      filter: LESSON_FILTER_ALL,
    },
    {
      key: "active",
      icon: CalendarClock,
      tone: "bg-info-subtle",
      value: String(items.filter((item) => item.status === LESSON_STATUSES.ACTIVE).length),
      filter: LESSON_STATUSES.ACTIVE,
    },
    {
      key: "completed",
      icon: CircleCheck,
      tone: "bg-success-subtle",
      value: students ? `${Math.round((completed / students) * PERCENT)}%` : "–",
      filter: null,
    },
    {
      key: "overdue",
      icon: CircleAlert,
      tone: "bg-warning-subtle",
      value: String(sum((item) => item.overdue)),
      filter: LESSON_FILTER_OVERDUE,
    },
  ] as const;
  return (
    <section aria-label={t("totalsLabel")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map(({ key, icon, tone, value, filter }) => {
        const body = (
          <>
            <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-control", tone)}>
              <Icon icon={icon} size="md" color="primary" />
            </span>
            <span className="min-w-0">
              <span className="block text-2xl leading-none font-semibold">{value}</span>
              <span className="mt-1 block text-xs text-fg-muted">{t(`totals.${key}`)}</span>
            </span>
          </>
        );
        if (filter === null)
          return (
            <div key={key} className={TILE_CLASS}>
              {body}
            </div>
          );
        const isOn = status === filter && filter !== LESSON_FILTER_ALL;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={isOn}
            onClick={() => onStatus(isOn ? LESSON_FILTER_ALL : filter)}
            className={cn(
              TILE_CLASS,
              "cursor-pointer transition-colors duration-fast hover:border-border-strong",
              isOn && "border-brand",
            )}
          >
            {body}
          </button>
        );
      })}
    </section>
  );
}
