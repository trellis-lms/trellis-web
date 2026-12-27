"use client";
import { useTranslations } from "next-intl";
import { TRACK_KINDS } from "@/entities/learning/videoStudy/videoStudy.constants";
import { trackKindOf } from "@/entities/learning/videoStudy/videoStudy.mapping";
import { useVideoTranscript } from "@/entities/learning/videoStudy/videoStudy.queries";

/**
 * Captions YouTube wrote by itself mishear words, and a dictation is marked against them. Also said when
 * nobody can tell who wrote them: silence would read as "a person did". Said while the lesson is new: once
 * saved, the teacher has read it.
 */
export function AutoCaptionsNotice({ transcriptId }: { transcriptId: string | undefined }) {
  const t = useTranslations("videoLessons.editor");
  const transcript = useVideoTranscript(transcriptId);
  const track = transcript.data?.track;
  if (!track) return null;
  const kind = trackKindOf(track.kind, track.kindKnown);
  if (kind === TRACK_KINDS.MANUAL) return null;
  return (
    <p className="border-b border-border bg-warning-subtle px-4 py-2 text-sm text-fg">
      {t(kind === TRACK_KINDS.UNKNOWN ? "unknownCaptions" : "autoCaptions")}
    </p>
  );
}
