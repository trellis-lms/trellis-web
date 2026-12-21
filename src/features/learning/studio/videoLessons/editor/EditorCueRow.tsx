"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import type { CueFlag } from "@/entities/instructor/videoLessons/videoLessons.constants";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { ReadingText } from "@/features/learning/learner/practice/pronunciation/ReadingText";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";
import { Pencil, Play } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

type Props = {
  cue: TranscriptSegment;
  translation: string;
  language: string;
  isKey: boolean;
  /** The lesson already has as many key sentences as it can hold. */
  isKeyLocked: boolean;
  flag: CueFlag | undefined;
  isPlaying: boolean;
  showReadings: boolean;
  onPlay: () => void;
  onToggleKey: () => void;
  onEdit: () => void;
  onClearFlag: () => void;
};

export function EditorCueRow(props: Props) {
  const t = useTranslations("videoLessons.editor");
  const { cue, translation, flag } = props;
  return (
    <div
      className={cn(
        "grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 px-4 py-2.5",
        props.isPlaying && "bg-info-subtle",
      )}
    >
      <span className="pt-0.5">
        <CheckboxInput
          label={t("pickKey", { sentence: cue.text })}
          isLabelHidden
          value={props.isKey}
          isDisabled={props.isKeyLocked}
          onChange={props.onToggleKey}
        />
      </span>
      {/* The whole sentence is the play button; readings are block content, which a button cannot hold. */}
      <div className="group relative min-w-0 rounded-control">
        <button
          type="button"
          aria-label={t("play", { sentence: cue.text })}
          onClick={props.onPlay}
          className="z-raised absolute inset-0 rounded-control"
        />
        <ReadingText
          text={cue.text}
          language={props.language}
          pronunciation={cue.pronunciation}
          showReadings={props.showReadings}
          className={cn("group-hover:text-accent", props.isKey && "font-semibold")}
        />
        <p className="mt-0.5 flex items-start gap-x-2 text-sm text-fg-muted">
          <span className="inline-flex shrink-0 items-center gap-1 pt-0.5 font-mono text-xs">
            <Icon icon={Play} size="xsm" />
            {formatMs(cue.startMs)}
          </span>
          <span className="min-w-0 break-words">{translation || t("noTranslation")}</span>
        </p>
      </div>
      <span className="hidden sm:block">
        <Button
          size="sm"
          variant="ghost"
          icon={<Icon icon={Pencil} size="sm" />}
          label={t("edit")}
          onClick={props.onEdit}
        />
      </span>
      <span className="sm:hidden">
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          icon={<Icon icon={Pencil} size="sm" />}
          label={t("edit")}
          onClick={props.onEdit}
        />
      </span>
      {flag ? (
        <div className="col-start-2 mt-1.5 flex flex-wrap items-center gap-2">
          <Badge variant="warning" label={t(`flags.${flag}`)} />
          <Button size="sm" variant="ghost" label={t("flagOk")} onClick={props.onClearFlag} />
        </div>
      ) : null}
    </div>
  );
}
