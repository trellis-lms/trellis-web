import type { ReactNode } from "react";
import { cn } from "@/ui/lib/cn";
import { VideoFocusHeader } from "./VideoFocusHeader";

/**
 * Focus mode, outside `(site)` and `(protected)`: no marketing header or footer, because the screen
 * is the video. It is public while there is no sign-in; the routes move under /learn afterwards.
 *
 * Each page renders this itself instead of a `(video-study)/layout.tsx`: the bundle budget counts
 * every layout's client chunk under `[locale]` towards every route, so a new layout grew all of them.
 */
export function VideoFocusShell({
  children,
  isWorkspace = false,
}: {
  children: ReactNode;
  /** The study screen: full width, and on desktop exactly one viewport tall (panels scroll inside). */
  isWorkspace?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col bg-canvas",
        isWorkspace ? "lg:h-dvh lg:max-h-dvh lg:flex-none lg:overflow-hidden" : null,
      )}
    >
      <VideoFocusHeader isWide={isWorkspace} />
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
