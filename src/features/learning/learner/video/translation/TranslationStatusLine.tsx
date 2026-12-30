"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Download, RefreshCw } from "@/ui/icons/lucide";
import { TypingDots } from "../capture/LiveFeedback";
import { TRANSLATION_STATUSES } from "./translation.constants";
import type { BrowserTranslation } from "./useBrowserTranslation";

const PERCENT = 100;

// Only a computer without the pack ever opens it, so it stays out of every page's first load.
const LanguagePackDialog = dynamic(() => import("./LanguagePackDialog").then((m) => m.LanguagePackDialog), {
  ssr: false,
});

/** Language pairs the learner said "not now" to, or already started from the dialog. */
const asked = new Set<string>();

/**
 * Above the transcript while the browser translates: the language pack's dialog and progress, or why
 * it cannot and what can be done instead.
 */
export function TranslationStatusLine({
  translation,
  total,
  onTranslateOnServer,
}: {
  translation: BrowserTranslation;
  total: number;
  /** Given when the server can translate this video. */
  onTranslateOnServer: (() => void) | undefined;
}) {
  const t = useTranslations("videoStudy.translation");
  const { status, progress, done, pair } = translation;
  const [, setAnswered] = useState("");

  if (status === TRANSLATION_STATUSES.IDLE || status === TRANSLATION_STATUSES.READY) return null;

  if (status === TRANSLATION_STATUSES.DOWNLOADING) {
    return (
      <div className="rounded-card bg-info-subtle px-3 py-3">
        <ProgressBar label={t("status.downloading")} value={Math.round(progress * PERCENT)} hasValueLabel />
        <p role="status" className="sr-only">
          {t("downloadingLive")}
        </p>
      </div>
    );
  }

  if (status === TRANSLATION_STATUSES.TRANSLATING) {
    return (
      <p aria-live="polite" className="flex items-center gap-2 text-xs text-fg-muted">
        <TypingDots />
        {t("status.translating", { done, total })}
      </p>
    );
  }

  const needsDownload = status === TRANSLATION_STATUSES.NEEDS_DOWNLOAD;
  const answer = () => {
    asked.add(pair);
    setAnswered(pair);
  };
  return (
    <div
      className={
        needsDownload
          ? "flex flex-wrap items-center justify-between gap-2 rounded-card bg-info-subtle px-3 py-2"
          : "flex flex-wrap items-center justify-between gap-2"
      }
    >
      <p role="status" className={needsDownload ? "text-xs text-fg" : "text-xs text-danger"}>
        {t(`status.${status}`)}
      </p>
      <span className="flex flex-wrap items-center gap-2">
        {needsDownload ? (
          <Button
            variant="primary"
            size="sm"
            icon={<Icon icon={Download} size="sm" />}
            label={t("download")}
            onClick={translation.download}
          />
        ) : (
          <>
            {status !== TRANSLATION_STATUSES.UNSUPPORTED ? (
              <Button
                variant="secondary"
                size="sm"
                icon={<Icon icon={RefreshCw} size="sm" />}
                label={t("retry")}
                onClick={translation.retry}
              />
            ) : null}
            {onTranslateOnServer ? (
              <Button
                variant="secondary"
                size="sm"
                label={t("translateOnServer")}
                onClick={onTranslateOnServer}
              />
            ) : null}
          </>
        )}
      </span>
      {needsDownload && !asked.has(pair) ? (
        <LanguagePackDialog
          onClose={answer}
          onDownload={() => {
            // The dialog's own click is the gesture; asked first, so a refusal cannot reopen it.
            translation.download();
            answer();
          }}
        />
      ) : null}
    </div>
  );
}
