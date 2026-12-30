"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Spinner } from "@astryxdesign/core/Spinner";

/** After this long the learner is told the wait is unusual, and that the video is theirs meanwhile. */
const SLOW_AFTER_MS = 15_000;
const LINE_WIDTHS = ["w-11/12", "w-3/4", "w-5/6", "w-2/3"];

/** Where the lines will appear while the captions are still being fetched. */
export function CaptionsPending() {
  const t = useTranslations("videoStudy");
  const [isSlow, setSlow] = useState(false);
  // A timer is an external system.
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="flex flex-col gap-4 p-4">
      <div role="status" className="flex flex-col gap-1">
        <p className="flex items-center gap-2 text-sm font-semibold text-fg">
          <Spinner size="sm" aria-label={t("pending.fetching")} />
          {t("pending.fetching")}
        </p>
        {isSlow ? <p className="text-sm text-fg-muted">{t("pending.takingLonger")}</p> : null}
      </div>
      <div aria-hidden className="flex flex-col gap-4">
        {LINE_WIDTHS.map((width) => (
          <Skeleton key={width} className={`h-10 rounded-control ${width}`} />
        ))}
      </div>
    </div>
  );
}
