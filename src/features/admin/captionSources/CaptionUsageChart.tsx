"use client";

import { useState, type PointerEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CAPTION_PROVIDER_NAMES,
  CAPTION_USAGE_METRICS,
} from "@/entities/adminCaptionSources/captionSources.constants";
import {
  CAPTION_PROVIDER_METRICS,
  totalCaptionUsage,
} from "@/entities/adminCaptionSources/captionSources.selectors";
import type {
  CaptionProviderId,
  CaptionUsage,
  CaptionUsageDay,
} from "@/entities/adminCaptionSources/captionSources.types";
import { formatDate, formatNumber } from "@/shared/lib/format";
import { cn } from "@/ui/lib/cn";
import { formatCaptionCost, formatCaptionSuccessRate } from "./captionSources.format";

const SHORT_DAY: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
const PERCENT = 100;
/** A day with any usage stays visible next to a much larger one. */
const MIN_BAR_PERCENT = 2;
/** Clean half-axis steps, scaled by a power of ten: the axis reads 0, one step, two steps. */
const STEPS = [1, 2, 3, 4, 5, 10] as const;

function axisStep(peak: number): number {
  const half = Math.max(1, peak / 2);
  const scale = 10 ** Math.floor(Math.log10(half));
  return (STEPS.find((step) => step * scale >= half) ?? 10) * scale;
}

/** Usage of one account per day. Pointing at a day swaps the figures above the bars for that day's. */
export function CaptionUsageChart({
  provider,
  days,
  today,
}: {
  provider: CaptionProviderId;
  days: readonly CaptionUsageDay[];
  today: string;
}) {
  const t = useTranslations("adminCaptions.usage");
  const locale = useLocale();
  const [picked, setPicked] = useState<string | null>(null);
  const name = CAPTION_PROVIDER_NAMES[provider];
  const metric = CAPTION_PROVIDER_METRICS[provider];
  const isCost = metric === CAPTION_USAGE_METRICS.COST;

  const amount = (usage: CaptionUsage) => (isCost ? usage.costMicros : usage.calls);
  const show = (value: number) => (isCost ? formatCaptionCost(value, locale) : formatNumber(value, locale));
  const rateOf = (usage: CaptionUsage) => formatCaptionSuccessRate(usage, locale);

  const total = totalCaptionUsage(days);
  const active = days.find((entry) => entry.day === picked);
  const shown = active ?? total;
  const highest = days.reduce<CaptionUsageDay | undefined>(
    (best, entry) => (best && amount(best) >= amount(entry) ? best : entry),
    undefined,
  );
  const step = axisStep(highest ? amount(highest) : 0);
  const top = step * 2;
  const ticks = [top, step, 0];
  const labelled = [days[0], days[Math.floor(days.length / 2)], days.at(-1)].filter((entry) => !!entry);

  /** The whole column is the target, not only its bar, and a finger can slide along the days. */
  function pick(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * days.length);
    setPicked(days[Math.min(Math.max(index, 0), days.length - 1)]?.day ?? null);
  }

  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-4 sm:p-5">
      <div>
        <h3 className="text-base font-semibold">{name}</h3>
        <p className="text-sm text-fg-muted">{t(`metrics.${metric}`)}</p>
      </div>
      {total.calls ? (
        <>
          <div>
            <p className="text-xs text-fg-muted">
              {!active
                ? t("total", { days: days.length })
                : active.day === today
                  ? t("today", { day: formatDate(active.day, locale, SHORT_DAY) })
                  : formatDate(active.day, locale, SHORT_DAY)}
            </p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
              <span className="text-xl font-semibold">
                {isCost ? show(amount(shown)) : t("calls", { count: shown.calls })}
              </span>
              <span className="text-sm text-fg-muted">
                {shown.calls
                  ? [
                      ...(isCost ? [t("calls", { count: shown.calls })] : []),
                      // A rate over calls that are all still running says nothing, so it is left out.
                      ...(shown.settled ? [t("success", { rate: rateOf(shown) ?? "" })] : []),
                    ].join(" · ")
                  : t("noCalls")}
              </span>
            </p>
          </div>
          <div
            role="img"
            aria-label={t("chartLabel", {
              metric: t(`metrics.${metric}`),
              name,
              days: days.length,
              total: show(amount(total)),
              peak: highest ? show(amount(highest)) : "",
              day: highest ? formatDate(highest.day, locale, SHORT_DAY) : "",
            })}
            className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 text-xs text-fg-muted tabular-nums"
          >
            <div className="flex h-36 flex-col justify-between text-right">
              {ticks.map((tick) => (
                <span key={tick} className="h-0 leading-none">
                  <span className="block -translate-y-1/2">{show(tick)}</span>
                </span>
              ))}
            </div>
            <div
              className="relative h-36 min-w-0 touch-pan-y"
              onPointerDown={pick}
              onPointerMove={pick}
              onPointerLeave={() => setPicked(null)}
            >
              <div className="absolute inset-0 flex flex-col justify-between">
                {ticks.map((tick) => (
                  <span key={tick} className="h-0 border-t border-border" />
                ))}
              </div>
              <div className="absolute inset-0 flex items-end">
                {days.map((entry) => (
                  <span key={entry.day} className="flex h-full min-w-0 flex-1 items-end justify-center px-px">
                    <span
                      className={cn(
                        "w-full max-w-6 rounded-t-sm bg-brand transition-opacity duration-fast",
                        active && active.day !== entry.day && "opacity-40",
                      )}
                      style={{
                        height: amount(entry)
                          ? `${Math.max(MIN_BAR_PERCENT, (amount(entry) / top) * PERCENT)}%`
                          : 0,
                      }}
                    />
                  </span>
                ))}
              </div>
            </div>
            <div className="col-start-2 flex justify-between">
              {labelled.map((entry) => (
                <span key={entry.day}>{formatDate(entry.day, locale, SHORT_DAY)}</span>
              ))}
            </div>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer text-fg-muted">{t("table")}</summary>
            <div className="mt-3 max-h-64 overflow-y-auto pr-2">
              <table className="w-full tabular-nums">
                <thead className="text-left text-xs text-fg-muted">
                  <tr>
                    <th className="py-1 font-medium">{t("columns.day")}</th>
                    <th className="py-1 pl-2 text-right font-medium">{t("columns.calls")}</th>
                    <th className="py-1 pl-2 text-right font-medium">{t("columns.success")}</th>
                    {isCost ? (
                      <th className="py-1 pl-2 text-right font-medium">{t("columns.cost")}</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {[...days].reverse().map((entry) => (
                    <tr key={entry.day} className="border-t border-border">
                      <td className="py-1 whitespace-nowrap">{formatDate(entry.day, locale, SHORT_DAY)}</td>
                      <td className="py-1 pl-2 text-right">{formatNumber(entry.calls, locale)}</td>
                      <td className="py-1 pl-2 text-right">{rateOf(entry) ?? t("noCalls")}</td>
                      {isCost ? (
                        <td className="py-1 pl-2 text-right">
                          {formatCaptionCost(entry.costMicros, locale)}
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <p className="text-sm text-fg-muted">{t("empty", { days: days.length })}</p>
      )}
    </li>
  );
}
