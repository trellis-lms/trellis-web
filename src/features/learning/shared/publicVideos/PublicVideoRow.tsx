import type { PublicVideo } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import { cn } from "@/ui/lib/cn";
import { PublicVideoCard } from "./PublicVideoCard";

const CARD_CLASSES = "w-64 shrink-0 snap-start sm:w-auto";
/** From `sm` up a row is one line, so a card past the last column is left out: by position. */
const PAST_COLUMNS = ["", "", "sm:hidden lg:block", "sm:hidden xl:block"] as const;

/** A few videos in one line: a sideways scroller on a phone, a grid from `sm` up. */
export function PublicVideoRow({ videos }: { videos: readonly PublicVideo[] }) {
  return (
    <ul className="-mx-1 flex snap-x gap-3 overflow-x-auto p-1 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible lg:grid-cols-3 xl:grid-cols-4">
      {videos.map((video, index) => (
        <li key={video.videoId} className={cn(CARD_CLASSES, PAST_COLUMNS[index])}>
          <PublicVideoCard video={video} />
        </li>
      ))}
    </ul>
  );
}
