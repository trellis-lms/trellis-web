"use client";

import { useTranslations } from "next-intl";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import type { MistakeSource, MistakeSummary } from "@/entities/learning/mistakes/mistakes.types";
import { cn } from "@/ui/lib/cn";
import { IconTile } from "@/ui/primitives/IconTile";
import { SOURCE_LOOK, SOURCE_ORDER } from "./mistakes.ui";

type Props = {
  bySource: MistakeSummary["bySource"];
  source: MistakeSource | "";
  onSource: (source: MistakeSource | "") => void;
};

/** How much is left to fix, and where it comes from. Pressing a source narrows the list to it. */
export function MistakeOverview({ bySource, source, onSource }: Props) {
  const t = useTranslations("mistakes.overview"),
    tSources = useTranslations("mistakes.sources");
  const totals = Object.values(bySource).reduce(
    (sum, count) => ({ open: sum.open + count.open, fixed: sum.fixed + count.fixed }),
    { open: 0, fixed: 0 },
  );
  const total = totals.open + totals.fixed;
  return (
    <section
      aria-label={t("label")}
      className="grid min-w-0 gap-3 sm:grid-cols-3 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]"
    >
      <div className="flex min-w-0 flex-col justify-between gap-4 rounded-card border border-border bg-surface p-5 sm:col-span-3 xl:col-span-1">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-4xl leading-none font-semibold tabular-nums">{totals.open}</span>
          <span className="text-sm text-fg-muted">{t("open")}</span>
        </p>
        <div className="flex flex-col gap-2">
          <ProgressBar
            label={t("progressLabel")}
            isLabelHidden
            variant="success"
            value={totals.fixed}
            max={Math.max(total, 1)}
          />
          <p className="text-xs text-fg-muted">{t("fixed", { fixed: totals.fixed, total })}</p>
        </div>
      </div>
      {SOURCE_ORDER.map((item) => {
        const { icon, tile } = SOURCE_LOOK[item];
        const count = bySource[item];
        const isActive = source === item;
        return (
          <button
            key={item}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSource(isActive ? "" : item)}
            className={cn(
              "flex min-w-0 cursor-pointer items-center gap-3 rounded-card border p-4 text-left transition-colors duration-fast sm:flex-col sm:items-start lg:flex-row lg:items-center xl:flex-col xl:items-start",
              isActive
                ? "border-brand bg-info-subtle"
                : "border-border bg-surface hover:border-border-strong",
            )}
          >
            <IconTile icon={icon} className={tile} />
            <span className="min-w-0">
              <span className="block text-sm font-semibold break-words">{tSources(item)}</span>
              <span className="mt-1 block text-xs text-fg-muted">
                {t("sourceCount", { open: count.open, fixed: count.fixed })}
              </span>
            </span>
          </button>
        );
      })}
    </section>
  );
}
