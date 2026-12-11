"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Ear, Mic, Square, Trash2 } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { CAPTURE_LANGUAGES, CAPTURE_STATUSES, isCaptureLanguage } from "./capture.constants";
import { LevelMeter, LiveRows, TypingDots } from "./LiveFeedback";
import type { TabTranscription } from "./useTabTranscription";

const BYTES_PER_MEGABYTE = 1_000_000;

export type CapturePanelProps = {
  transcription: TabTranscription;
  /** Whether the transcript list follows below, which changes how much the panel explains. */
  hasSegments: boolean;
  className?: string;
};

/** Controls of listening mode, above the transcript it writes. */
export function CapturePanel({ transcription, hasSegments, className }: CapturePanelProps) {
  const t = useTranslations("videoStudy.capture");
  const tLanguages = useTranslations("videoStudy.languages");
  const { status, error, progress, pendingSpans, live } = transcription;

  if (!transcription.isSupported) {
    return (
      <section className={cn("flex flex-col gap-1 p-4", className)} aria-label={t("label")}>
        <h2 className="text-sm font-semibold text-fg">{t("unsupportedTitle")}</h2>
        <p className="text-sm text-fg-muted">{t("errors.unsupported")}</p>
      </section>
    );
  }

  const isActive = status === CAPTURE_STATUSES.LOADING_MODEL || status === CAPTURE_STATUSES.LISTENING;

  if (isActive) {
    const downloaded = progress && progress.totalBytes > 0 && progress.loadedBytes < progress.totalBytes;
    const isListening = status === CAPTURE_STATUSES.LISTENING;
    const hearsNothing = live.level === 0 && live.heard === undefined && pendingSpans.length === 0;
    let message = t("loadingModel");
    if (isListening && pendingSpans.length > 0) message = t("listeningBusy", { count: pendingSpans.length });
    else if (isListening && hearsNothing) message = t("listeningSilent");
    else if (isListening) message = t("listeningIdle");
    return (
      <section className={cn("flex flex-col gap-3 p-4", className)} aria-label={t("label")}>
        <div className="flex items-center gap-3 rounded-card bg-surface-sunken px-3 py-2.5">
          {isListening ? <LevelMeter level={live.level} className="shrink-0" /> : <Spinner size="sm" />}
          <p className="flex min-w-0 flex-1 items-center gap-2 text-sm text-fg" aria-live="polite">
            {isListening && pendingSpans.length > 0 ? <TypingDots className="shrink-0" /> : null}
            <span className="min-w-0">{message}</span>
          </p>
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon icon={Square} size="sm" />}
            label={t("stop")}
            onClick={transcription.stop}
          />
        </div>
        {status === CAPTURE_STATUSES.LOADING_MODEL ? (
          <ProgressBar
            label={t("modelProgress")}
            isIndeterminate={!downloaded}
            value={progress?.loadedBytes ?? 0}
            max={progress?.totalBytes || 1}
            hasValueLabel={Boolean(downloaded)}
            formatValueLabel={(value, max) =>
              t("megabytes", {
                loaded: Math.round(value / BYTES_PER_MEGABYTE),
                total: Math.round(max / BYTES_PER_MEGABYTE),
              })
            }
          />
        ) : null}
        {hasSegments ? null : (
          <ul aria-label={t("label")} className="flex flex-col gap-0.5">
            <LiveRows pending={pendingSpans} live={live} />
          </ul>
        )}
        <p className="text-xs text-fg-subtle">{t("playHint")}</p>
      </section>
    );
  }

  return (
    <section className={cn("flex flex-col gap-3 p-4", className)} aria-label={t("label")}>
      {hasSegments ? null : (
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-fg">{t("title")}</h2>
          <p className="text-sm text-fg-muted">{t("description")}</p>
        </div>
      )}
      <div className={cn("flex flex-wrap gap-2", hasSegments ? "items-center" : "items-end")}>
        <div className="min-w-36 flex-1">
          <Selector
            label={t("language")}
            // Once sentences exist the panel shrinks to one toolbar row above them.
            isLabelHidden={hasSegments}
            variant={hasSegments ? "secondary" : "input"}
            startIcon={hasSegments ? Mic : undefined}
            size="sm"
            value={transcription.language}
            onChange={(value) => {
              if (isCaptureLanguage(value)) transcription.setLanguage(value);
            }}
            options={CAPTURE_LANGUAGES.map((language) => ({ value: language, label: tLanguages(language) }))}
            width="100%"
          />
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={<Icon icon={Ear} size="sm" />}
          label={hasSegments ? t("resume") : t("start")}
          isLoading={status === CAPTURE_STATUSES.REQUESTING}
          onClick={() => void transcription.start()}
        />
        {hasSegments ? (
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            icon={<Icon icon={Trash2} size="sm" />}
            label={t("clear")}
            onClick={transcription.clear}
          />
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {t(`errors.${error}`)}
        </p>
      ) : hasSegments ? null : (
        <p className="text-xs text-fg-subtle">{t("shareHint")}</p>
      )}
    </section>
  );
}
