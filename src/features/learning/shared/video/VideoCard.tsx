import type { MouseEvent, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/ui/lib/cn";
import { VideoThumbnail } from "./VideoThumbnail";

export type VideoCardProps = {
  href: string;
  onClick?: (event: MouseEvent) => void;
  videoId: string;
  durationSeconds: number | undefined;
  title: string;
  channel?: string;
  /** Shown on the picture's top left corner. */
  badge?: string;
  /** A thin bar right under the picture. */
  progress?: ReactNode;
  /** Picture beside the words while the enclosing `@container` is narrower than `md`. */
  isRowWhenNarrow?: boolean;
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
  onClick,
  videoId,
  durationSeconds,
  title,
  channel,
  badge,
  progress,
  isRowWhenNarrow: isRow = false,
  stats,
  children,
  action,
}: VideoCardProps) {
  return (
    <div className="relative h-full min-w-0">
      <Link
        href={href}
        onClick={onClick}
        className={cn(
          "group flex h-full min-w-0 overflow-hidden rounded-card border border-border bg-surface transition-colors duration-fast hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          isRow ? "items-start gap-3 p-2 @md:flex-col @md:items-stretch @md:gap-0 @md:p-0" : "flex-col",
        )}
      >
        <div className={isRow ? "w-2/5 shrink-0 @md:w-full" : undefined}>
          <VideoThumbnail
            videoId={videoId}
            durationSeconds={durationSeconds}
            badge={badge}
            className={isRow ? "rounded-control @md:rounded-none" : "rounded-none"}
          />
          {progress}
        </div>
        <span className={cn("flex min-w-0 flex-1 flex-col gap-1", isRow ? "@md:p-3" : "p-3")}>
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
