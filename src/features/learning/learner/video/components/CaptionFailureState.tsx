"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import {
  FAILURE_CODES,
  VIDEO_STUDY_LIMITS,
  type FailureCode,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { parseCaptionFile } from "@/entities/learning/videoStudy/videoStudy.vtt";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import {
  CircleAlert,
  Ear,
  ExternalLink,
  FileText,
  Languages,
  Lock,
  ShieldOff,
  Upload,
  VideoOff,
} from "@/ui/icons/lucide";

const FAILURE_ICONS = {
  [FAILURE_CODES.NO_CAPTIONS]: FileText,
  [FAILURE_CODES.VIDEO_UNAVAILABLE]: VideoOff,
  [FAILURE_CODES.LOGIN_REQUIRED]: Lock,
  [FAILURE_CODES.UPSTREAM_BLOCKED]: ShieldOff,
  [FAILURE_CODES.LANGUAGE_UNAVAILABLE]: Languages,
  [FAILURE_CODES.UPSTREAM_ERROR]: CircleAlert,
} as const;

/** Listening needs a video the embedded player can play; these failures only lack captions. */
const LISTENABLE_FAILURES: readonly FailureCode[] = [
  FAILURE_CODES.NO_CAPTIONS,
  FAILURE_CODES.UPSTREAM_BLOCKED,
  FAILURE_CODES.LANGUAGE_UNAVAILABLE,
  FAILURE_CODES.UPSTREAM_ERROR,
];

const ACCEPTED_FILES = ".vtt,.srt,text/vtt";
const UPLOAD_ERRORS = { TOO_LARGE: "tooLarge", EMPTY: "empty" } as const;
type UploadError = (typeof UPLOAD_ERRORS)[keyof typeof UPLOAD_ERRORS];

export type CaptionFailureStateProps = {
  code: FailureCode;
  onUploaded: (segments: TranscriptSegment[]) => void;
  onWatchOnly: () => void;
  /** Opens the video in listening mode, which writes the transcript while it plays; no button without it. */
  onListen?: () => void;
  onRetry: () => void;
  /**
   * This browser cannot listen and the hosted service already had its try, so a blocked YouTube
   * leaves a computer (listening mode) as the way to a transcript.
   */
  needsComputer?: boolean;
};

/** One failed-captions screen per cause, each with the two ways forward the plan promises. */
export function CaptionFailureState({
  code,
  onUploaded,
  onWatchOnly,
  onListen,
  onRetry,
  needsComputer = false,
}: CaptionFailureStateProps) {
  const t = useTranslations("videoStudy.failed");
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<UploadError | undefined>(undefined);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (file.size > VIDEO_STUDY_LIMITS.MAX_UPLOAD_BYTES) {
      setUploadError(UPLOAD_ERRORS.TOO_LARGE);
      return;
    }
    const segments = parseCaptionFile(await file.text());
    if (segments.length === 0) {
      setUploadError(UPLOAD_ERRORS.EMPTY);
      return;
    }
    setUploadError(undefined);
    onUploaded(segments);
  }

  return (
    <div role="alert" className="rounded-dialog border border-border bg-surface px-6 py-10 md:py-12">
      <EmptyState
        headingLevel={2}
        icon={<Icon icon={FAILURE_ICONS[code]} size="lg" />}
        title={t(`${code}.title`)}
        description={
          needsComputer && code === FAILURE_CODES.UPSTREAM_BLOCKED
            ? t("upstreamBlocked.useComputer")
            : t(`${code}.description`)
        }
        actions={
          <div className="flex flex-wrap justify-center gap-2">
            {onListen && LISTENABLE_FAILURES.includes(code) ? (
              <Button
                variant="primary"
                icon={<Icon icon={Ear} size="sm" />}
                label={t("listen")}
                onClick={onListen}
              />
            ) : null}
            <Button
              variant={onListen && LISTENABLE_FAILURES.includes(code) ? "secondary" : "primary"}
              icon={<Icon icon={Upload} size="sm" />}
              label={t("upload")}
              onClick={() => inputRef.current?.click()}
            />
            <Button
              variant="secondary"
              icon={<Icon icon={ExternalLink} size="sm" />}
              label={t("watchOnly")}
              onClick={onWatchOnly}
            />
            <Button variant="ghost" label={t("tryAnother")} onClick={onRetry} />
          </div>
        }
      />
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_FILES}
        className="sr-only"
        tabIndex={-1}
        aria-label={t("upload")}
        onChange={(event) => {
          void handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {uploadError ? (
        <p className="mt-2 text-center text-sm text-danger">{t(`uploadError.${uploadError}`)}</p>
      ) : (
        <p className="mt-2 text-center text-xs text-fg-subtle">{t("uploadHint")}</p>
      )}
    </div>
  );
}
