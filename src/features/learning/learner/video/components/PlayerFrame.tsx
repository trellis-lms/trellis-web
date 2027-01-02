"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { thumbnailUrl } from "@/features/learning/shared/video/thumbnailUrl";
import { Play } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import type { PlayerPoster } from "../hooks/useYouTubePlayer";

export type PlayerFrameProps = {
  /** Callback ref of the empty element `useYouTubePlayer` appends its iframe to. */
  containerRef: (element: HTMLDivElement | null) => void;
  isReady: boolean;
  /** The player's own `poster`: there is no iframe under it. */
  poster: PlayerPoster | undefined;
  /** Lets the desktop workspace stretch the frame to the free height instead of a fixed 16:9 box. */
  className?: string;
};

/** A 16:9 box for the player, flush with the top of the stage card. The skeleton sits under the iframe, so it disappears once video paints. */
export function PlayerFrame({ containerRef, isReady, poster, className }: PlayerFrameProps) {
  const t = useTranslations("videoStudy.player");
  return (
    <div className={cn("relative aspect-video w-full overflow-hidden bg-surface-sunken", className)}>
      {isReady || poster ? null : <Skeleton className="absolute inset-0 size-full" />}
      <div ref={containerRef} aria-label={t("label")} role="region" className="absolute inset-0" />
      {poster ? <Poster key={poster.videoId} {...poster} /> : null}
    </div>
  );
}

/** The video's picture and our own play button: nothing of YouTube's lies on it before it is asked for. */
function Poster({ videoId, play }: PlayerPoster) {
  const t = useTranslations("videoStudy.player");
  const [isMissing, setMissing] = useState(false);
  return (
    <button
      type="button"
      aria-label={t("play")}
      onClick={play}
      className="group absolute inset-0 grid cursor-pointer place-items-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
    >
      {isMissing ? null : (
        // A plain image: YouTube already serves it at this size.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl(videoId)}
          alt=""
          className="absolute inset-0 size-full object-cover"
          onError={() => setMissing(true)}
        />
      )}
      <span className="relative grid size-16 place-items-center rounded-full bg-brand text-on-brand motion-safe:transition-transform motion-safe:duration-fast motion-safe:group-hover:scale-110">
        <Icon icon={Play} size="lg" color="inherit" />
      </span>
    </button>
  );
}
