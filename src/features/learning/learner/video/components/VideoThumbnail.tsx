"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff, Play } from "@/ui/icons/lucide";
import { Icon } from "@astryxdesign/core/Icon";
import { cn } from "@/ui/lib/cn";
import { formatClock } from "@/features/learning/shared/learning.format";
import { thumbnailUrl } from "../shared/video.format";

export type VideoThumbnailProps = {
  /** Decorative: the title next to the tile names the video. */
  videoId: string;
  /** Absent while the length is not known yet. */
  durationSeconds: number | undefined;
  className?: string;
};

const TILE_SIZES = "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw";

/** The YouTube thumbnail with the length in the corner and a play button that appears on hover. */
export function VideoThumbnail({ videoId, durationSeconds, className }: VideoThumbnailProps) {
  const [hasFailed, setHasFailed] = useState(false);
  return (
    <div
      className={cn(
        "relative isolate aspect-video overflow-hidden rounded-card bg-surface-sunken",
        className,
      )}
    >
      {/* Served by YouTube's image host; there is nothing to optimise on our side. */}
      {hasFailed ? (
        <span aria-hidden className="absolute inset-0 grid place-items-center text-fg-subtle">
          <Icon icon={ImageOff} size="lg" />
        </span>
      ) : (
        <Image
          src={thumbnailUrl(videoId)}
          alt=""
          fill
          unoptimized
          sizes={TILE_SIZES}
          onError={() => setHasFailed(true)}
          className="object-cover transition-transform duration-slow ease-standard group-hover:scale-105"
        />
      )}
      <span
        aria-hidden
        className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-normal ease-standard group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <span className="grid size-12 place-items-center rounded-full bg-overlay text-on-overlay">
          <Icon icon={Play} size="md" />
        </span>
      </span>
      {durationSeconds === undefined ? null : (
        <span className="absolute right-2 bottom-2 rounded-control bg-overlay px-1.5 py-0.5 font-mono text-xs text-on-overlay">
          {formatClock(durationSeconds)}
        </span>
      )}
    </div>
  );
}
