import type { ReactNode } from "react";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { cn } from "@/ui/lib/cn";
import { LearnerTimeZoneSync } from "@/features/learning/learner/video/shared/LearnerTimeZoneSync";
import { AppHeader } from "@/app/[locale]/_components/AppHeader";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { VideoFocusHeader } from "./VideoFocusHeader";

/**
 * Video study inside `(protected)`. The library carries the site header so it reads as part of the
 * site; the study screen is focus mode, with its own slim header, because the screen is the video.
 * Routes keep the `/video` URLs so the CSP header in `next.config.ts` (`VIDEO_STUDY_PATH_SEGMENT`)
 * continues to match them.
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
      {isWorkspace ? (
        <VideoFocusHeader isWide />
      ) : (
        <AppHeader isDemo={mockedDomains().has(MOCK_DOMAIN.AUTH)} />
      )}
      <div className="flex min-h-0 flex-1 flex-col">
        <RequirePermission permission={PERMISSIONS.VIDEO_STUDY_USE}>
          <LearnerTimeZoneSync />
          {children}
        </RequirePermission>
      </div>
    </div>
  );
}
