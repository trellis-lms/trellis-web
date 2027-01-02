"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import type { MessageKey } from "@/i18n/i18n.types";
import { INTRO_VIDEOS, INTRO_VIDEO_SIZE, type IntroFilm } from "@/shared/constants/introVideo.constants";
import { useIsWatched } from "@/shared/hooks/useIsWatched";
import { cn } from "@/ui/lib/cn";

const PLAY_AT_RATIO = 0.5;
/** One screen above and below. */
const FETCH_MARGIN = "100% 0px";

/**
 * A film with what happens in it written out in the reader's language: the captions in the picture are
 * in the film's own language and the sound is music only. It plays muted by itself while at least half of it is on screen
 * and pauses otherwise, so several films on one page do not all decode at once; nothing but the poster is
 * fetched until it is about a screen away.
 */
export function IntroVideo({ film, className }: { film: IntroFilm; className?: string }) {
  const t = useTranslations("onboarding.video");
  const tRoot = useTranslations();
  const files = INTRO_VIDEOS[film];
  const ref = useRef<HTMLVideoElement>(null);
  const isWatched = useIsWatched(ref, PLAY_AT_RATIO);
  const isNear = useIsWatched(ref, 0, FETCH_MARGIN);
  // React does not write `muted` into server HTML, and set once it leaves the viewer free to unmute.
  useEffect(() => {
    if (ref.current) ref.current.muted = true;
  }, []);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (isWatched) {
      // A refused autoplay (low power) just leaves the poster and the controls.
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [isWatched]);
  const prefix = `onboarding.video.${film}.captions`;
  const captions = Object.keys(tRoot.raw(prefix as MessageKey));
  const tStep = (key: string) =>
    tRoot.rich(`${prefix}.${key}` as MessageKey, { em: (chunks) => <strong>{chunks}</strong> });
  return (
    <div className={cn("mx-auto w-full min-w-0", className)}>
      <div className="aspect-video overflow-hidden rounded-card border border-border bg-surface">
        <video
          ref={ref}
          controls
          muted
          loop
          playsInline
          preload={isNear ? "auto" : "none"}
          poster={files.poster}
          width={INTRO_VIDEO_SIZE.width}
          height={INTRO_VIDEO_SIZE.height}
          aria-label={t(`${film}.name`)}
          className="size-full"
        >
          <source src={files.webm} type="video/webm" />
          <source src={files.mp4} type="video/mp4" />
          {t("noScript")}
        </video>
      </div>
      <details className="mt-2 text-sm text-fg-muted">
        <summary className="cursor-pointer py-1 font-medium text-fg">{t("steps")}</summary>
        <ol className="mt-1 list-decimal space-y-1 pl-5">
          {captions.map((key) => (
            <li key={key}>{tStep(key)}</li>
          ))}
        </ol>
      </details>
    </div>
  );
}
