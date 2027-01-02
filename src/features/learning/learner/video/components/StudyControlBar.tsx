"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import {
  PLAYBACK_RATES,
  SUBTITLE_VISIBILITY,
  type SubtitleVisibility,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { ChevronLeft, ChevronRight, Keyboard, Pause, Play, Repeat, X } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { CAPTION_SIZES, type CaptionSize } from "../hooks/useCaptionSize";
import { formatMs } from "../shared/video.format";

export type AbLoop = { startMs: number | undefined; endMs: number | undefined };

export type StudyControlBarProps = {
  isPlaying: boolean;
  isReady: boolean;
  rate: number;
  isLooping: boolean;
  abLoop: AbLoop;
  positionMs: number;
  visibility: SubtitleVisibility;
  captionSize: CaptionSize;
  isBilingual: boolean;
  hasTranslation: boolean;
  autoScroll: boolean;
  onToggle: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onRate: (rate: number) => void;
  onToggleLoop: () => void;
  onSetA: () => void;
  onSetB: () => void;
  onClearAb: () => void;
  onVisibility: (value: SubtitleVisibility) => void;
  onCaptionSize: (value: CaptionSize) => void;
  onBilingual: (value: boolean) => void;
  onAutoScroll: (value: boolean) => void;
  /** The switch for readings, where the language has any. */
  readingsSwitch?: ReactNode;
  /** What a mark in the subtitles means, while it can be seen. */
  note?: string | undefined;
  /** A transcript action (reload) shown with the subtitle settings, on every screen size. */
  transcriptAction?: ReactNode;
  /** A phone shows play, the sentence steps and speed with the player, so they are not repeated here. */
  hasOwnTransport?: boolean;
  /** A phone's button for the translation; it takes the place of the bilingual switch. */
  translationToggle?: ReactNode;
};

/** Transport and study controls under the player. Every control has a text or aria label. */
export function StudyControlBar(props: StudyControlBarProps) {
  const t = useTranslations("videoStudy.controls");
  const { abLoop } = props;
  const hasAb = abLoop.startMs !== undefined || abLoop.endMs !== undefined;

  return (
    <div className={cn("@container flex flex-col", !props.hasOwnTransport && "border-t border-border")}>
      {/* Two groups, playing and repeating: one line when the player is wide, one line each when it is not. */}
      <div className="flex flex-col gap-3 px-3 py-3 md:px-4 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        {props.hasOwnTransport ? null : (
          <div className="flex min-w-0 items-center gap-1.5">
            <IconButton
              label={t("previous")}
              tooltip={t("previousHint")}
              icon={<Icon icon={ChevronLeft} size="sm" />}
              variant="ghost"
              onClick={props.onPrevious}
            />
            <Button
              variant="primary"
              label={props.isPlaying ? t("pause") : t("play")}
              icon={<Icon icon={props.isPlaying ? Pause : Play} size="sm" />}
              isDisabled={!props.isReady}
              onClick={props.onToggle}
            />
            <IconButton
              label={t("next")}
              tooltip={t("nextHint")}
              icon={<Icon icon={ChevronRight} size="sm" />}
              variant="ghost"
              onClick={props.onNext}
            />
            <span className="px-1.5 font-mono text-sm text-fg-muted tabular-nums">
              {formatMs(props.positionMs)}
            </span>
            <div className="ml-auto @2xl:ml-0">
              <Selector
                label={t("speed")}
                isLabelHidden
                size="sm"
                variant="secondary"
                value={String(props.rate)}
                onChange={(value) => props.onRate(Number(value))}
                options={PLAYBACK_RATES.map((rate) => ({ value: String(rate), label: t("rate", { rate }) }))}
              />
            </div>
          </div>
        )}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <ToggleButton
            size="sm"
            isPressed={props.isLooping}
            label={t("loopSentence")}
            icon={<Icon icon={Repeat} size="sm" />}
            onPressedChange={props.onToggleLoop}
          />
          <div className="flex items-center gap-1" role="group" aria-label={t("abGroup")}>
            <Button
              variant="secondary"
              size="sm"
              label={abLoop.startMs === undefined ? t("setA") : t("aAt", { time: formatMs(abLoop.startMs) })}
              onClick={props.onSetA}
            />
            <Button
              variant="secondary"
              size="sm"
              label={abLoop.endMs === undefined ? t("setB") : t("bAt", { time: formatMs(abLoop.endMs) })}
              isDisabled={abLoop.startMs === undefined || props.positionMs <= abLoop.startMs}
              onClick={props.onSetB}
            />
            {hasAb ? (
              <IconButton
                label={t("clearAb")}
                icon={<Icon icon={X} size="sm" />}
                variant="ghost"
                size="sm"
                onClick={props.onClearAb}
              />
            ) : null}
          </div>
        </div>
      </div>

      <StudySettings {...props} />
    </div>
  );
}

/** How the subtitles are shown and followed: under the transport, and in a phone's settings sheet. */
export function StudySettings(props: StudyControlBarProps & { isInSheet?: boolean }) {
  const t = useTranslations("videoStudy.controls");
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-5 gap-y-3 px-3",
        !props.isInSheet && "border-t border-border bg-canvas py-3 md:px-4 @2xl:justify-start",
      )}
    >
      <SegmentedControl
        label={t("subtitles")}
        size="sm"
        value={props.visibility}
        onChange={(value) => {
          const next = Object.values(SUBTITLE_VISIBILITY).find((candidate) => candidate === value);
          if (next) props.onVisibility(next);
        }}
      >
        <SegmentedControlItem value={SUBTITLE_VISIBILITY.SHOWN} label={t("show")} />
        <SegmentedControlItem value={SUBTITLE_VISIBILITY.BLURRED} label={t("blur")} />
        <SegmentedControlItem value={SUBTITLE_VISIBILITY.HIDDEN} label={t("hide")} />
      </SegmentedControl>
      {props.transcriptAction}
      <SegmentedControl
        label={t("captionSize")}
        size="sm"
        value={props.captionSize}
        onChange={(value) => {
          const next = Object.values(CAPTION_SIZES).find((candidate) => candidate === value);
          if (next) props.onCaptionSize(next);
        }}
      >
        {Object.values(CAPTION_SIZES).map((size) => (
          <SegmentedControlItem key={size} value={size} label={t(`captionSizes.${size}`)} />
        ))}
      </SegmentedControl>
      <div className="flex min-w-0 basis-full flex-wrap items-center gap-x-5 gap-y-3 @2xl:basis-auto">
        {props.translationToggle ?? (
          <Switch
            label={t("bilingual")}
            value={props.isBilingual}
            onChange={props.onBilingual}
            isDisabled={!props.hasTranslation}
          />
        )}
        {props.readingsSwitch}
        <Switch label={t("autoScroll")} value={props.autoScroll} onChange={props.onAutoScroll} />
      </div>
      <p className="hidden items-center gap-1.5 text-xs text-fg-subtle sm:flex xl:ml-auto">
        <Icon icon={Keyboard} size="xsm" />
        {t("shortcutsShort")}
      </p>
      {props.note ? <p className="basis-full text-xs text-fg-muted">{props.note}</p> : null}
    </div>
  );
}
