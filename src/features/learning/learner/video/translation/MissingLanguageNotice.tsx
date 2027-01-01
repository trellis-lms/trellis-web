"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { BACKEND_TRANSCRIPT_STATUSES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { X } from "@/ui/icons/lucide";
import { isCaptureLanguage } from "../capture/capture.constants";
import { TRANSLATION_SOURCES } from "../shared/studyCapabilities";
import type { useStudyTranslation } from "../hooks/useStudyTranslation";
import { TRANSLATION_STATUSES, type TranslationStatus } from "./translation.constants";
import { isServiceUnavailable } from "./translationUnavailable";

const DEVICE_REFUSALS: readonly TranslationStatus[] = [
  TRANSLATION_STATUSES.UNSUPPORTED,
  TRANSLATION_STATUSES.UNAVAILABLE,
  TRANSLATION_STATUSES.FAILED,
  TRANSLATION_STATUSES.NO_ANSWER,
];

/** The message under `videoStudy.missingLanguage`: what the learner gets instead of what they asked for. */
function messageKeyOf(asked: string, translation: ReturnType<typeof useStudyTranslation>) {
  const { machineTarget, isStored, isOnServer, server, retryServer, isServerUnavailable } = translation;
  if (machineTarget !== asked) return "original";
  if (isStored) return "translated";
  const error = retryServer.error ?? server.error;
  // The notice below then says why there is no translation, so this one only says what is studied.
  const isOff = translation.capabilities.translation === TRANSLATION_SOURCES.OFF;
  if (isOff || isServerUnavailable || (isOnServer && isServiceUnavailable(server.data, error)))
    return "original";
  const isRefused = isOnServer
    ? Boolean(error) || server.data?.status === BACKEND_TRANSCRIPT_STATUSES.FAILED
    : DEVICE_REFUSALS.includes(translation.machine.status);
  return isRefused ? "untranslated" : "translated";
}

export type MissingLanguageNoticeProps = {
  /** The language the captions are in. */
  spoken: string;
  /** The language the learner asked for, as the address carries it. */
  asked: string;
  translation: ReturnType<typeof useStudyTranslation>;
};

/** Says that the video has no captions in the asked language, so the learner knows what they study. */
export function MissingLanguageNotice({ spoken, asked, translation }: MissingLanguageNoticeProps) {
  const t = useTranslations("videoStudy.missingLanguage");
  const locale = useLocale();
  const [isDismissed, setDismissed] = useState(false);
  // The address is anybody's to edit.
  if (isDismissed || !isCaptureLanguage(asked) || asked === spoken) return null;
  const names = new Intl.DisplayNames([locale], { type: "language" });
  return (
    <div role="status" className="flex items-start gap-2 rounded-control bg-info-subtle py-1 pr-1 pl-3">
      <p className="flex-1 py-1 text-xs text-fg">
        {t(messageKeyOf(asked, translation), {
          spoken: names.of(spoken) ?? spoken,
          asked: names.of(asked) ?? asked,
        })}
      </p>
      <IconButton
        variant="ghost"
        size="sm"
        icon={<Icon icon={X} size="sm" />}
        label={t("dismiss")}
        onClick={() => setDismissed(true)}
      />
    </div>
  );
}
