import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import {
  SUBTITLE_VISIBILITY,
  type SubtitleVisibility,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { EyeOff } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { ReadingText } from "../../practice/pronunciation/ReadingText";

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
}: CurrentCaptionProps) {
  const t = useTranslations("videoStudy.player"),
    tPractice = useTranslations("videoPractice");
  return (
    <div
      aria-live="off"
      className="flex min-h-24 flex-col items-center justify-center gap-1.5 border-t border-border px-5 py-4 text-center"
    >
      {isConcealed ? (
        <p className="flex items-center gap-2 text-sm text-fg-subtle">
          <Icon icon={EyeOff} size="sm" />
          {tPractice("concealed")}
        </p>
      ) : segment ? (
        <>
          <ReadingText
            text={segment.text}
            language={language}
            pieces={segment.pieces}
            showReadings={showReadings}
            className={cn(
              "text-lg leading-snug font-semibold md:text-xl",
              isUpcoming ? "text-fg-subtle" : "text-fg",
              VISIBILITY_CLASSES[visibility],
            )}
          />
          {isBilingual && translation ? (
            <p className="text-sm text-fg-muted md:text-base">{translation.text}</p>
          ) : null}
        </>
      ) : isAwaited ? null : (
        <p className="text-sm text-fg-subtle">{t("noCaption")}</p>
      )}
    </div>
  );
}
