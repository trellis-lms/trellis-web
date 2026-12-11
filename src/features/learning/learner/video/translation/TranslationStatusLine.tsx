"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Download } from "@/ui/icons/lucide";
import { TypingDots } from "../capture/LiveFeedback";
import { TRANSLATION_STATUSES } from "./translation.constants";
import type { BrowserTranslation } from "./useBrowserTranslation";

const PERCENT = 100;

/** One line under the language selectors while the browser translates, or why it cannot. */
export function TranslationStatusLine({
  translation,
  total,
}: {
  translation: BrowserTranslation;
  total: number;
}) {
  const t = useTranslations("videoStudy.translation");
  const { status, progress, done } = translation;
  if (status === TRANSLATION_STATUSES.IDLE || status === TRANSLATION_STATUSES.READY) return null;
  if (status === TRANSLATION_STATUSES.DOWNLOADING) {
    return (
      <ProgressBar label={t("status.downloading")} value={Math.round(progress * PERCENT)} hasValueLabel />
    );
  }
  if (status === TRANSLATION_STATUSES.NEEDS_DOWNLOAD) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-card bg-info-subtle px-3 py-2">
        <p className="text-xs text-fg">{t("status.needsDownload")}</p>
        <Button
          variant="primary"
          size="sm"
          icon={<Icon icon={Download} size="sm" />}
          label={t("download")}
          onClick={translation.download}
        />
      </div>
    );
  }
  const isWorking = status === TRANSLATION_STATUSES.TRANSLATING;
  return (
    <p
      aria-live="polite"
      className={isWorking ? "flex items-center gap-2 text-xs text-fg-muted" : "text-xs text-danger"}
    >
      {isWorking ? <TypingDots /> : null}
      {isWorking ? t("status.translating", { done, total }) : t(`status.${status}`)}
    </p>
  );
}
