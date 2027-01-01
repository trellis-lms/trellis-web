import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import {
  SUBTITLE_VISIBILITY,
  type SubtitleVisibility,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { EyeOff } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { CAPTION_SIZE_CLASSES, type CaptionSize } from "../hooks/useCaptionSize";
import { CaptionWords, type CaptionWordPress } from "./CaptionWords";

export type CurrentCaptionProps = {
  segment: TranscriptSegment | undefined;
  translation: TranscriptSegment | undefined;
  visibility: SubtitleVisibility;
  isBilingual: boolean;
  /** The sentence is not playing yet (paused before it, or between sentences). */
  isUpcoming: boolean;
  language: string;
  showReadings: boolean;
  /** An exercise is asking for this very sentence, so neither it nor its translation is shown. */
  isConcealed: boolean;
  /** The captions are still being fetched, so no sentence is not yet "no caption here". */
  isAwaited?: boolean;
  size: CaptionSize;
  /** Pinned with the video on a phone: tighter, and a long sentence is cut (the transcript has it all). */
  isPinned?: boolean;
  words: CaptionWordPress;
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
  language,
  showReadings,
  isConcealed,
  isAwaited = false,
  size,
  isPinned = false,
  words,
}: CurrentCaptionProps) {
  const t = useTranslations("videoStudy.player"),
    tPractice = useTranslations("videoPractice");
  const sizes = CAPTION_SIZE_CLASSES[size];
  return (
    <div
      aria-live="off"
      className={cn(
        "flex flex-col items-center justify-center border-t border-border text-center",
        isPinned ? "min-h-14 gap-0.5 px-3 py-1" : "min-h-24 gap-1.5 px-5 py-4",
      )}
    >
      {isConcealed ? (
        <p className="flex items-center gap-2 text-sm text-fg-subtle">
          <Icon icon={EyeOff} size="sm" />
          {tPractice("concealed")}
        </p>
      ) : segment ? (
        <>
          <CaptionWords
            {...words}
            text={segment.text}
            language={language}
            pieces={segment.pieces}
            showReadings={showReadings}
            className={cn(
              "leading-snug font-semibold",
              sizes.caption,
              isPinned && "line-clamp-2 leading-tight",
              isUpcoming ? "text-fg-subtle" : "text-fg",
              VISIBILITY_CLASSES[visibility],
            )}
          />
          {isBilingual && translation ? (
            <p
              className={cn(
                "text-fg-muted",
                sizes.captionTranslation,
                isPinned && ["leading-tight", sizes.pinnedTranslation],
              )}
            >
              {translation.text}
            </p>
          ) : null}
        </>
      ) : isAwaited ? null : (
        <p className="text-sm text-fg-subtle">{t("noCaption")}</p>
      )}
    </div>
  );
}
