import { useTranslations } from "next-intl";
import {
  SUBTITLE_VISIBILITY,
  type SubtitleVisibility,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { cn } from "@/ui/lib/cn";

export type CurrentCaptionProps = {
  segment: TranscriptSegment | undefined;
  translation: TranscriptSegment | undefined;
  visibility: SubtitleVisibility;
  isBilingual: boolean;
  /** The sentence is not playing yet (paused before it, or between sentences). */
  isUpcoming: boolean;
};

const VISIBILITY_CLASSES: Record<SubtitleVisibility, string> = {
  [SUBTITLE_VISIBILITY.SHOWN]: "",
  [SUBTITLE_VISIBILITY.BLURRED]: "blur-sm select-none",
  [SUBTITLE_VISIBILITY.HIDDEN]: "invisible",
};

/** The sentence now playing, big, under the player. It follows the hide / blur / show choice. */
export function CurrentCaption({
  segment,
  translation,
  visibility,
  isBilingual,
  isUpcoming,
}: CurrentCaptionProps) {
  const t = useTranslations("videoStudy.player");
  return (
    <div
      aria-live="off"
      className="flex min-h-24 flex-col items-center justify-center gap-1.5 border-t border-border px-5 py-4 text-center"
    >
      {segment ? (
        <>
          <p
            className={cn(
              "text-lg leading-snug font-semibold md:text-xl",
              isUpcoming ? "text-fg-subtle" : "text-fg",
              VISIBILITY_CLASSES[visibility],
            )}
          >
            {segment.text}
          </p>
          {isBilingual && translation ? (
            <p className="text-sm text-fg-muted md:text-base">{translation.text}</p>
          ) : null}
        </>
      ) : (
        <p className="text-sm text-fg-subtle">{t("noCaption")}</p>
      )}
    </div>
  );
}
