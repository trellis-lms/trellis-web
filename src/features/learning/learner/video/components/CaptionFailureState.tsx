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
import { ExternalLink, FileText, Lock, ShieldOff, Upload, VideoOff } from "@/ui/icons/lucide";

const FAILURE_ICONS = {
  [FAILURE_CODES.NO_CAPTIONS]: FileText,
  [FAILURE_CODES.VIDEO_UNAVAILABLE]: VideoOff,
  [FAILURE_CODES.LOGIN_REQUIRED]: Lock,
  [FAILURE_CODES.UPSTREAM_BLOCKED]: ShieldOff,
} as const;

const ACCEPTED_FILES = ".vtt,.srt,text/vtt";
const UPLOAD_ERRORS = { TOO_LARGE: "tooLarge", EMPTY: "empty" } as const;
type UploadError = (typeof UPLOAD_ERRORS)[keyof typeof UPLOAD_ERRORS];

export type CaptionFailureStateProps = {
  code: FailureCode;
  onUploaded: (segments: TranscriptSegment[]) => void;
  onWatchOnly: () => void;
  onRetry: () => void;
};

/** One failed-captions screen per cause, each with the two ways forward the plan promises. */
export function CaptionFailureState({ code, onUploaded, onWatchOnly, onRetry }: CaptionFailureStateProps) {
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
        description={t(`${code}.description`)}
        actions={
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              variant="primary"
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
