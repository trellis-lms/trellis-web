"use client";

import { useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Selector } from "@astryxdesign/core/Selector";
import { Slider } from "@astryxdesign/core/Slider";
import { Switch } from "@astryxdesign/core/Switch";
import { PLAYBACK_RATES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { ChevronLeft, ChevronRight, Maximize, Pause, Play, Settings, X } from "@/ui/icons/lucide";
import type { PhonePlayer, YouTubePlayerState } from "../hooks/useYouTubePlayer";
import { formatMs } from "../shared/video.format";

const MS_PER_SECOND = 1000;
const BottomSheet = dynamic(() => import("@astryxdesign/core/BottomSheet").then((mod) => mod.BottomSheet), {
  ssr: false,
});
/** The time is written under the bar instead. */
const NO_VALUE_DISPLAY = "none";

/**
 * A phone's controls under a player loaded without YouTube's, in one row so the video stays large:
 * the sentence steps where the page has them, play, the seek bar over the time, speed and fullscreen
 * (or, where there is none, the gear that opens the settings).
 */
export function PlayerTransport({
  state,
  phone,
  onToggle,
  onSeek,
  onRate,
  onPrevious,
  onNext,
  settings,
}: {
  state: YouTubePlayerState;
  phone: PhonePlayer;
  onToggle: () => void;
  onSeek: (positionMs: number) => void;
  onRate: (rate: number) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  /** The page's own study settings, shown in the sheet the gear opens. */
  settings?: ReactNode;
}) {
  const t = useTranslations("videoStudy.controls");
  // Where the thumb is while it is held; the player is told when it is let go.
  const [held, setHeld] = useState<number | undefined>(undefined);
  const [areSettingsOpen, setSettingsOpen] = useState(false);
  const duration = Math.max(1, Math.floor(state.durationMs / MS_PER_SECOND));
  const at = held ?? Math.min(duration, Math.floor(state.positionMs / MS_PER_SECOND));
  return (
    <div className="flex min-w-0 items-center gap-0.5">
      {onPrevious ? (
        <IconButton
          label={t("previous")}
          icon={<Icon icon={ChevronLeft} size="sm" />}
          variant="ghost"
          onClick={onPrevious}
        />
      ) : null}
      <IconButton
        label={state.isPlaying ? t("pause") : t("play")}
        icon={<Icon icon={state.isPlaying ? Pause : Play} size="sm" />}
        variant="secondary"
        isDisabled={!state.isReady}
        onClick={onToggle}
      />
      {onNext ? (
        <IconButton
          label={t("next")}
          icon={<Icon icon={ChevronRight} size="sm" />}
          variant="ghost"
          onClick={onNext}
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col px-1.5">
        <Slider
          label={t("seek")}
          isLabelHidden
          min={0}
          max={duration}
          value={at}
          valueDisplay={NO_VALUE_DISPLAY}
          isDisabled={!state.isReady || state.durationMs === 0}
          formatValue={(value) => formatMs(value * MS_PER_SECOND)}
          onChange={(value: number) => setHeld(value)}
          onChangeEnd={(value: number) => {
            setHeld(undefined);
            onSeek(value * MS_PER_SECOND);
          }}
        />
        <span className="truncate text-center font-mono text-xs leading-none text-fg-muted tabular-nums">
          {formatMs(at * MS_PER_SECOND)} / {formatMs(state.durationMs)}
        </span>
      </div>
      <Selector
        label={t("speed")}
        isLabelHidden
        variant="secondary"
        value={String(state.rate)}
        onChange={(value) => onRate(Number(value))}
        options={PLAYBACK_RATES.map((rate) => ({ value: String(rate), label: t("rate", { rate }) }))}
      />
      {phone.enterFullscreen ? (
        <IconButton
          label={t("fullscreen")}
          icon={<Icon icon={Maximize} size="sm" />}
          variant="ghost"
          onClick={phone.enterFullscreen}
        />
      ) : (
        <>
          <IconButton
            label={t("playerSettings")}
            icon={<Icon icon={Settings} size="sm" />}
            variant="ghost"
            onClick={() => setSettingsOpen(true)}
          />
          <BottomSheet
            isOpen={areSettingsOpen}
            onOpenChange={setSettingsOpen}
            label={t("playerSettings")}
            height="hug"
            padding={0}
          >
            <div className="flex flex-col gap-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="flex items-center justify-between gap-2 px-3">
                <h2 className="text-lg font-semibold text-fg">{t("playerSettings")}</h2>
                <IconButton
                  label={t("closeSettings")}
                  icon={<Icon icon={X} size="sm" />}
                  variant="ghost"
                  onClick={() => setSettingsOpen(false)}
                />
              </div>
              {settings}
              <div className="px-3">
                <Switch
                  label={t("youtubeButtons")}
                  value={phone.youtubeButtons}
                  onChange={phone.setYoutubeButtons}
                />
              </div>
            </div>
          </BottomSheet>
        </>
      )}
    </div>
  );
}
