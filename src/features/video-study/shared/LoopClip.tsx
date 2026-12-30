"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { cn } from "@/ui/lib/cn";
import { SHOWCASE_CLIP } from "./studyDemo.constants";

/**
 * The silent loop of the sample film, poster first. Nothing is downloaded until it is told to play,
 * so a hidden or unseen copy costs no film. Playing and pausing a media element is driving an
 * external system, which is what an effect is for; muted + playsInline is what lets phones autoplay.
 */
export function LoopClip({ isPlaying, className }: { isPlaying: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (isPlaying) {
      // A refused autoplay (low power) just leaves the poster showing.
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [isPlaying]);
  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      poster={SHOWCASE_CLIP.poster}
      aria-hidden
      tabIndex={-1}
      className={cn("absolute inset-0 size-full object-cover", className)}
    >
      <source src={SHOWCASE_CLIP.mp4} type="video/mp4" />
    </video>
  );
}

/** True while the element is on screen and the tab is in front, so nothing moves unseen. */
export function useIsWatched(ref: RefObject<Element | null>) {
  const [isOnScreen, setIsOnScreen] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setIsOnScreen(Boolean(entry?.isIntersecting)));
    observer.observe(node);
    const onVisibility = () => setIsTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ref]);
  return isOnScreen && isTabVisible;
}
