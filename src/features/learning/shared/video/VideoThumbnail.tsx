"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff, Play } from "@/ui/icons/lucide";
import { Icon } from "@astryxdesign/core/Icon";
import { cn } from "@/ui/lib/cn";
import { formatClock } from "@/features/learning/shared/learning.format";
import { YOUTUBE_PLACEHOLDER_WIDTH, YOUTUBE_THUMBNAIL_FILES } from "@/shared/constants/youtube.constants";
import { thumbnailUrl } from "./thumbnailUrl";

export type VideoThumbnailProps = {
  /** Decorative: the title next to the tile names the video. */
  videoId: string;
  /** Absent while the length is not known yet. */
  durationSeconds: number | undefined;
  className?: string;
  /** Words in the top left corner, such as the spoken language. */
  badge?: string;
};

const TILE_SIZES = "(min-width: 1280px) 20vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw";

/** The YouTube thumbnail with the length in the corner and a play button that appears on hover. */
export function VideoThumbnail({ videoId, durationSeconds, className, badge }: VideoThumbnailProps) {
  const [hasFailed, setHasFailed] = useState(false);
  // Starts with the sharp file; a missing one comes back as a tiny placeholder, so step down once.
  const [file, setFile] = useState<(typeof YOUTUBE_THUMBNAIL_FILES)[keyof typeof YOUTUBE_THUMBNAIL_FILES]>(
    YOUTUBE_THUMBNAIL_FILES.SHARP,
  );
  const stepDown = () =>
    file === YOUTUBE_THUMBNAIL_FILES.SHARP ? setFile(YOUTUBE_THUMBNAIL_FILES.FALLBACK) : setHasFailed(true);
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
          src={thumbnailUrl(videoId, file)}
          alt=""
          fill
          unoptimized
          sizes={TILE_SIZES}
          onError={stepDown}
          onLoad={(event) => {
            if (event.currentTarget.naturalWidth <= YOUTUBE_PLACEHOLDER_WIDTH) stepDown();
          }}
          className="object-cover transition-transform duration-slow ease-standard motion-safe:group-hover:scale-[1.03]"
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
      {badge ? (
        <span className="absolute top-2 left-2 rounded-control bg-overlay px-2 py-0.5 text-xs text-on-overlay">
          {badge}
        </span>
      ) : null}
      {durationSeconds === undefined ? null : (
        <span className="absolute right-2 bottom-2 rounded-control bg-overlay px-1.5 py-0.5 font-mono text-xs text-on-overlay">
          {formatClock(durationSeconds)}
        </span>
      )}
    </div>
  );
}
