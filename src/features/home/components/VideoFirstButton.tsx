"use client";

import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import type { ComponentProps } from "react";
import { Button } from "@astryxdesign/core/Button";
import { useEntryHref } from "@/features/shell/useEntryHref";
import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";

/** `href` omitted means the app entry: sign-in when signed out, the first open area when signed in. */
type Target = { href?: string; label: string };

export type VideoFirstButtonProps = Omit<ComponentProps<typeof Button>, "href" | "label"> & {
  /** Where the button leads while video study is on: the product's front door. */
  video: Target;
  /** Where it leads while video study is off, so the page never points at a closed screen. */
  fallback: Target;
};

/** A call to action that opens video study when it is switched on, and something else when not. */
export function VideoFirstButton({ video, fallback, ...props }: VideoFirstButtonProps) {
  const isVideoOn = useIsRouteOpen(VIDEO_STUDY_ROUTES.library);
  const entryHref = useEntryHref();
  const target = isVideoOn ? video : fallback;
  return <Button {...props} href={target.href ?? entryHref} label={target.label} />;
}
