"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import {
  BACKEND_TRANSCRIPT_STATUSES as STATUS,
  TRANSLATION_FAILURE_CODES,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { TRANSLATION_STATUSES } from "@/features/learning/learner/video/translation/translation.constants";
import { isServiceUnavailable } from "@/features/learning/learner/video/translation/translationUnavailable";
import type { useLessonEnrichment } from "./useLessonEnrichment";

const PERCENT = 100;

/** How far the meanings of the sentences are, or what the teacher can do when they do not come. */
export function MeaningsNotice({ enrichment }: { enrichment: ReturnType<typeof useLessonEnrichment> }) {
  const t = useTranslations("videoLessons.editor.meanings");
  const tStudy = useTranslations("videoStudy.translation");
  const { translation, total, isTranslating } = enrichment;
  if (!isTranslating) return null;
  const { machine, isOnServer, server, retryServer } = translation;

  let text: string = t("waiting");
  let action: { label: string; onClick: () => void } | undefined;
  if (translation.isServerUnavailable) {
    text = t("unavailable");
  } else if (isOnServer) {
    const error = retryServer.error ?? server.error;
    if (server.isError || server.data?.status === STATUS.FAILED) {
      const failed = server.data;
      text = isServiceUnavailable(failed, error) ? t("unavailable") : t("failed");
      // Asking again changes nothing until the server has a translation provider.
      if (failed?.failureCode !== TRANSLATION_FAILURE_CODES.NOT_CONFIGURED)
        action = {
          label: t("retry"),
          onClick: () =>
            failed
              ? retryServer.mutate({ id: failed.transcriptId, language: failed.targetLanguage })
              : void server.refetch(),
        };
    }
  } else if (machine.status === TRANSLATION_STATUSES.NEEDS_DOWNLOAD) {
    text = t("download");
    action = { label: t("downloadAction"), onClick: machine.download };
  } else if (machine.status === TRANSLATION_STATUSES.DOWNLOADING) {
    text = t("downloading", { percent: Math.round(machine.progress * PERCENT) });
  } else if (machine.status === TRANSLATION_STATUSES.TRANSLATING) {
    text = t("working", { done: machine.done, total });
  } else if (
    machine.status === TRANSLATION_STATUSES.UNAVAILABLE ||
    machine.status === TRANSLATION_STATUSES.UNSUPPORTED ||
    machine.status === TRANSLATION_STATUSES.FAILED ||
    machine.status === TRANSLATION_STATUSES.NO_ANSWER
  ) {
    text = t("failed");
    // Pressed, never automatic: the server translation counts against a daily limit.
    if (translation.serverInstead)
      action = { label: tStudy("translateOnServer"), onClick: translation.serverInstead };
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-sunken px-4 py-2 text-sm">
      <p role="status" className="min-w-0 text-fg-muted">
        {text}
      </p>
      {action ? <Button size="sm" variant="secondary" label={action.label} onClick={action.onClick} /> : null}
    </div>
  );
}
