"use client";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { CircleCheck } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

export type LessonTab<T extends string> = { id: T; label: string; done?: number; total?: number };

/** The way through the lesson: every part can be opened, and the figures say what is left in it. */
export function LessonStepBar<T extends string>({
  tabs,
  active,
  onOpen,
}: {
  tabs: readonly LessonTab<T>[];
  active: T;
  onOpen: (id: T) => void;
}) {
  const t = useTranslations("videoLessons.student");
  return (
    <nav aria-label={t("stepsLabel")} className="min-w-0">
      <ol className="grid auto-cols-fr grid-flow-col gap-1.5 sm:gap-2">
        {tabs.map((tab) => {
          const isDone = tab.total !== undefined && tab.done === tab.total;
          const isActive = tab.id === active;
          return (
            <li key={tab.id} className="min-w-0">
              <button
                type="button"
                aria-current={isActive ? "step" : undefined}
                onClick={() => onOpen(tab.id)}
                className={cn(
                  "flex h-full min-h-11 w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-control border px-0.5 py-1.5 text-xs leading-tight transition-colors duration-fast sm:flex-row sm:gap-2 sm:px-3 sm:py-2 sm:text-sm",
                  isActive
                    ? "border-brand bg-info-subtle font-semibold text-fg-brand"
                    : "border-border bg-surface hover:bg-surface-hover",
                )}
              >
                <span className="max-w-full text-center text-balance">{tab.label}</span>
                {isDone ? (
                  <span className="flex items-center text-fg">
                    <Icon icon={CircleCheck} size="sm" color="success" />
                    <span className="sr-only">{t("stepDone")}</span>
                  </span>
                ) : tab.total === undefined ? null : (
                  <span className="text-xs font-normal text-fg-muted tabular-nums">
                    {tab.done}/{tab.total}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
