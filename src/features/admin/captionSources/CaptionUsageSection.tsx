"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { CAPTION_USAGE_PERIODS } from "@/entities/adminCaptionSources/captionSources.constants";
import { providerUsage } from "@/entities/adminCaptionSources/captionSources.selectors";
import type { CaptionUsagePeriod } from "@/entities/adminCaptionSources/captionSources.types";
import { PREVIEW_NOW } from "@/entities/identityAdmin/identityAdmin.constants";
import { dayKey } from "@/shared/lib/format";
import { useAdminCaptionSources } from "../shared/providers/AdminCaptionSourcesProvider";
import { CaptionUsageChart } from "./CaptionUsageChart";

/** Limits reset at midnight UTC, so the days of the charts are UTC days too. */
const USAGE_TIME_ZONE = "UTC";
const PERIODS = Object.values(CAPTION_USAGE_PERIODS);

/** One chart per account: each bills by its own unit, so their bars never share an axis. */
export function CaptionUsageSection() {
  const t = useTranslations("adminCaptions.usage");
  const { model } = useAdminCaptionSources();
  const [period, setPeriod] = useState<CaptionUsagePeriod>(CAPTION_USAGE_PERIODS.MONTH);
  const today = dayKey(PREVIEW_NOW, USAGE_TIME_ZONE);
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
      <ul className="grid min-w-0 gap-4 lg:grid-cols-2">
        {model.keys.map(({ provider }) => (
          <CaptionUsageChart
            key={provider}
            provider={provider}
            days={providerUsage(model, provider, period, today)}
            today={today}
          />
        ))}
      </ul>
    </section>
  );
}
