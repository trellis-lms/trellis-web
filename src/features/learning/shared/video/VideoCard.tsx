import type { ReactNode } from "react";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Link } from "@/i18n/navigation";
import { VideoThumbnail } from "./VideoThumbnail";

export type VideoCardProps = {
  href: string;
  videoId: string;
  durationSeconds: number | undefined;
  title: string;
  channel?: string;
  /** Shown on the picture's top left corner. */
  badge?: string;
  /** One small line of figures. */
  stats?: ReactNode;
  /** More of the body, inside the link. */
  children?: ReactNode;
  /** A control over the picture, outside the link so it can be pressed on its own. */
  action?: ReactNode;
};

/** A video as a card: the recent grid and the public library draw the same one. */
export function VideoCard({
  href,
  videoId,
  durationSeconds,
  title,
  channel,
  badge,
  stats,
  children,
  action,
}: VideoCardProps) {
  return (
    <div className="relative h-full min-w-0">
      <Link
        href={href}
        className="group flex h-full min-w-0 flex-col overflow-hidden rounded-card border border-border bg-surface transition-colors duration-fast hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <VideoThumbnail
          videoId={videoId}
          durationSeconds={durationSeconds}
          badge={badge}
          className="rounded-none"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-1 p-3">
          <span className="line-clamp-2 text-sm font-semibold break-words text-fg">{title}</span>
          {channel ? <span className="truncate text-xs text-fg-muted">{channel}</span> : null}
          {stats ? <span className="text-xs text-fg-subtle">{stats}</span> : null}
          {children}
        </span>
      </Link>
      {action}
    </div>
  );
}

/** The shape of a card while its video is read. */
export function VideoCardSkeleton() {
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-surface">
      <Skeleton className="aspect-video w-full" />
      <div className="flex flex-col gap-2 p-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
  );
}
