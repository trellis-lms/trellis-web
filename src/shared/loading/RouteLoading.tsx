import type { ReactNode } from "react";
import { PageShell, SCREEN_STATES } from "@/ui/layout/PageShell";
import { LoadingRegion } from "./LoadingRegion";

/**
 * What a route's `loading.tsx` shows inside the shell as soon as the screen is asked for: its title,
 * when that needs no data, over the shape of its content. One such boundary per route: a second one
 * above it would be prefetched in its place.
 */
export function RouteLoading({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <PageShell
      title={title}
      description={description}
      state={SCREEN_STATES.LOADING}
      loading={<LoadingRegion>{children}</LoadingRegion>}
      // A focus screen's panel has no gutter of its own.
      className="in-data-flush:p-6"
    />
  );
}
