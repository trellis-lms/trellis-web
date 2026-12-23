"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { CAPTION_USAGE_PERIODS } from "@/entities/adminCaptionSources/captionSources.constants";
import { useCaptionUsage } from "@/entities/adminCaptionSources/captionSources.queries";
import type { CaptionUsagePeriod } from "@/entities/adminCaptionSources/captionSources.types";
import { CaptionUsageChart } from "./CaptionUsageChart";

const PERIODS = Object.values(CAPTION_USAGE_PERIODS);

/** One chart per account: each bills by its own unit, so their bars never share an axis. */
export function CaptionUsageSection() {
  const t = useTranslations("adminCaptions.usage");
  const [period, setPeriod] = useState<CaptionUsagePeriod>(CAPTION_USAGE_PERIODS.MONTH);
  const usage = useCaptionUsage(period);
  return (
    <section aria-labelledby="caption-usage" className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="caption-usage" className="text-lg font-semibold">
            {t("title")}
          </h2>
          <p className="mt-1 text-sm text-fg-muted">{t("description")}</p>
        </div>
        <SegmentedControl
          size="sm"
          label={t("periodLabel")}
          value={String(period)}
          onChange={(value) => setPeriod(PERIODS.find((days) => String(days) === value) ?? period)}
        >
          {PERIODS.map((days) => (
            <SegmentedControlItem key={days} value={String(days)} label={t("period", { days })} />
          ))}
        </SegmentedControl>
      </div>
      {usage.isPending ? <Skeleton className="h-64 w-full rounded-card" /> : null}
      {usage.isError ? (
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <p className="text-sm text-danger">{t("error")}</p>
          <Button size="sm" variant="secondary" label={t("retry")} onClick={() => void usage.refetch()} />
        </div>
      ) : null}
      <ul className="grid min-w-0 gap-4 lg:grid-cols-2">
        {usage.data?.map(({ provider, days }) => (
          <CaptionUsageChart key={provider} provider={provider} days={days} today={days.at(-1)?.day ?? ""} />
        ))}
      </ul>
    </section>
  );
}
