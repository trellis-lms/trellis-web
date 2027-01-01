"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Switch } from "@astryxdesign/core/Switch";
import {
  CAPTION_CURRENCY,
  CAPTION_LIMITS,
  CAPTION_SOURCE_STATES,
  CAPTION_USAGE_PERIODS,
  MICROS_PER_DOLLAR,
  MOVE_DIRECTIONS,
} from "@/entities/adminCaptionSources/captionSources.constants";
import { captionSourceState } from "@/entities/adminCaptionSources/captionSources.selectors";
import type {
  CaptionKeyState,
  CaptionSourceActivity,
  CaptionSourceSetting,
  CaptionSourceState,
  MoveDirection,
} from "@/entities/adminCaptionSources/captionSources.types";
import { formatNumber, formatTime } from "@/shared/lib/format";
import { ArrowDown, ArrowUp } from "@/ui/icons/lucide";
import { formatCaptionCost, formatCaptionSuccessRate } from "./captionSources.format";
import { useCaptionSourceName } from "./useCaptionSourceName";

const STATE_VARIANTS: Record<CaptionSourceState, BadgeVariant> = {
  [CAPTION_SOURCE_STATES.ACTIVE]: "success",
  [CAPTION_SOURCE_STATES.OFF]: "neutral",
  [CAPTION_SOURCE_STATES.NO_KEY]: "error",
  [CAPTION_SOURCE_STATES.KEY_REJECTED]: "error",
  [CAPTION_SOURCE_STATES.RESTING]: "warning",
  [CAPTION_SOURCE_STATES.CAPPED]: "warning",
};

export function CaptionSourceRow({
  setting,
  activity,
  keyState,
  readAt,
  resetsAt,
  order,
  onChange,
}: {
  setting: CaptionSourceSetting;
  activity: CaptionSourceActivity;
  keyState: CaptionKeyState;
  /** When the figures were read; a rest that ended before then no longer shows. */
  readAt: string;
  /** When today's figures and the daily caps start again. */
  resetsAt: string;
  /** Absent for the video check, which has no place in the order. */
  order?: { position: number; total: number; onMove: (direction: MoveDirection) => void };
  onChange: (next: CaptionSourceSetting) => void;
}) {
  const t = useTranslations("adminCaptions");
  const locale = useLocale();
  const name = useCaptionSourceName()(setting.id);
  const state = captionSourceState(setting, activity, keyState, readAt);
  const cost = formatCaptionCost(activity.costMicros, locale);
  const figures = [
    { key: "calls", label: t("figures.calls"), value: formatNumber(activity.calls, locale) },
    {
      key: "success",
      label: t("figures.success"),
      value: formatCaptionSuccessRate(activity, locale) ?? t("figures.none"),
    },
    {
      key: "cost",
      label: t("figures.cost"),
      value:
        setting.dailyCostCapMicros === null
          ? cost
          : t("figures.ofCap", { cost, cap: formatCaptionCost(setting.dailyCostCapMicros, locale) }),
    },
  ];
  const periods = [
    { days: CAPTION_USAGE_PERIODS.WEEK, totals: activity.last7Days },
    { days: CAPTION_USAGE_PERIODS.MONTH, totals: activity.last30Days },
  ];
  return (
    <li className="grid min-w-0 gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {order ? (
            <span className="grid size-8 shrink-0 place-items-center rounded-control bg-surface-sunken text-sm font-semibold tabular-nums">
              {formatNumber(order.position, locale)}
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold">{name}</h3>
              {activity.isAvailable ? (
                <Badge
                  variant={STATE_VARIANTS[state]}
                  label={
                    state === CAPTION_SOURCE_STATES.RESTING && activity.restingUntil
                      ? t("states.resting", { time: formatTime(activity.restingUntil, locale) })
                      : t(`states.${state}`)
                  }
                />
              ) : (
                <Badge variant="neutral" label={t("comingSoon")} />
              )}
            </div>
            <p className="mt-1 text-sm text-fg-muted">{t(`sources.${setting.id}`)}</p>
          </div>
        </div>
        <p className="flex flex-wrap gap-x-2 text-xs text-fg-muted">
          <span className="font-semibold text-fg">{t("figures.today")}</span>
          <span>{t("figures.resets", { time: formatTime(resetsAt, locale) })}</span>
        </p>
        <dl className="grid grid-cols-3 gap-3 text-sm">
          {figures.map((figure) => (
            <div key={figure.key} className="min-w-0">
              <dt className="text-xs text-fg-muted">{figure.label}</dt>
              <dd className="mt-1 font-medium break-words tabular-nums">{figure.value}</dd>
            </div>
          ))}
        </dl>
        <ul className="flex flex-col gap-1 text-xs text-fg-muted tabular-nums">
          {periods.map(({ days, totals }) => (
            <li key={days}>
              {t("figures.period", {
                days,
                calls: totals.calls,
                successes: totals.successes,
                cost: formatCaptionCost(totals.costMicros, locale),
              })}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <Switch
            label={t("enable")}
            value={setting.enabled}
            isDisabled={!activity.isAvailable}
            onChange={(enabled) => onChange({ ...setting, enabled })}
          />
          {order ? (
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                isIconOnly
                icon={<Icon icon={ArrowUp} size="sm" />}
                label={t("moveUp", { name })}
                isDisabled={order.position === 1}
                onClick={() => order.onMove(MOVE_DIRECTIONS.UP)}
              />
              <Button
                size="sm"
                variant="ghost"
                isIconOnly
                icon={<Icon icon={ArrowDown} size="sm" />}
                label={t("moveDown", { name })}
                isDisabled={order.position === order.total}
                onClick={() => order.onMove(MOVE_DIRECTIONS.DOWN)}
              />
            </div>
          ) : null}
        </div>
        {setting.dailyCostCapMicros !== null ? (
          <NumberInput
            label={t("costCap")}
            value={setting.dailyCostCapMicros / MICROS_PER_DOLLAR}
            min={0}
            max={CAPTION_LIMITS.MAX_DOLLARS}
            step={CAPTION_LIMITS.DOLLAR_STEP}
            units={CAPTION_CURRENCY}
            isWheelEnabled={false}
            width="100%"
            onChange={(dollars) =>
              onChange({ ...setting, dailyCostCapMicros: Math.round(dollars * MICROS_PER_DOLLAR) })
            }
          />
        ) : (
          <NumberInput
            label={t("callCap")}
            value={setting.dailyCallCap}
            placeholder={t("noLimit")}
            min={0}
            max={CAPTION_LIMITS.MAX_CALLS}
            isIntegerOnly
            hasClear
            isWheelEnabled={false}
            width="100%"
            onChange={(dailyCallCap: number | null) => onChange({ ...setting, dailyCallCap })}
          />
        )}
      </div>
    </li>
  );
}
