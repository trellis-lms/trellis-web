"use client";
import { useTranslations } from "next-intl";
import { BACKEND_TRACK_KINDS } from "@/entities/learning/videoStudy/videoStudy.constants";
import { useVideoTranscript } from "@/entities/learning/videoStudy/videoStudy.queries";

/**
 * Captions YouTube wrote by itself mishear words, and a dictation is marked against them. Said while the
 * lesson is new: once saved, the teacher has read it.
 */
export function AutoCaptionsNotice({ transcriptId }: { transcriptId: string | undefined }) {
  const t = useTranslations("videoLessons.editor");
  const transcript = useVideoTranscript(transcriptId);
  if (transcript.data?.track?.kind !== BACKEND_TRACK_KINDS.GENERATED) return null;
  return (
    <p className="border-b border-border bg-warning-subtle px-4 py-2 text-sm text-fg">{t("autoCaptions")}</p>
  );
}
