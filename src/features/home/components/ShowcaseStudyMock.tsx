"use client";

import { useEffect, useRef, useState, type AnimationEvent, type RefObject } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { formatClock } from "@/features/learning/shared/learning.format";
import { Languages, Play, Repeat } from "@/ui/icons/lucide";
import { IN_VIEW_SCALE } from "@/ui/motion/InView";
import { cn } from "@/ui/lib/cn";
import { Icon } from "@astryxdesign/core/Icon";
import { DictationScene, WordsScene } from "./ShowcaseScenePanels";
import { SHOWCASE_SCENES, useShowcaseScene, type ShowcaseScene } from "./ShowcaseScene";
import {
  SHOWCASE_CLIP,
  SHOWCASE_LINES,
  SHOWCASE_LINE_INDEX,
  SHOWCASE_TRANSLATION_KEYS,
  SHOWCASE_VIDEO,
} from "./videoShowcase.constants";

const LINE_OF_SCENE: Record<ShowcaseScene, number> = {
  [SHOWCASE_SCENES.DICTATION]: SHOWCASE_LINE_INDEX.DICTATION,
  [SHOWCASE_SCENES.WORDS]: SHOWCASE_LINE_INDEX.WORDS,
};

/** The scenes as the study screen's own tab names, in the order the mode cards list them. */
const SCENE_TABS = [
  { scene: SHOWCASE_SCENES.DICTATION, tab: "dictation" },
  { scene: SHOWCASE_SCENES.WORDS, tab: "words" },
] as const;

const KARAOKE_DELAYS = ["stagger-3", "stagger-4", "stagger-5", "stagger-6", "stagger-7"] as const;
/** The preview plays at this speed, one of the study screen's own rates. */
const SHOWCASE_RATE = 0.75;
const CHIP =
  "flex h-7 items-center gap-1.5 rounded-control border border-border bg-surface px-2 text-xs font-semibold text-fg-muted";

/** True while the mock is on screen and the tab is in front, so nothing animates unseen. */
function useIsWatched(ref: RefObject<HTMLDivElement | null>) {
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

/**
 * Plays the silent loop only while it can be seen. Playing and pausing a media element is driving an
 * external system, which is what an effect is for; muted + playsInline is what lets phones autoplay.
 */
function LoopClip({ isPlaying }: { isPlaying: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (isPlaying) {
      // A refused autoplay (data saver, low power) just leaves the poster showing.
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
      preload="metadata"
      poster={SHOWCASE_CLIP.poster}
      className="absolute inset-0 size-full object-cover transition-transform duration-slow ease-standard group-hover:scale-105"
    >
      <source src={SHOWCASE_CLIP.mp4} type="video/mp4" />
    </video>
  );
}

/**
 * A picture of the study screen, drawn in markup around a short silent loop of the film; no player
 * loads. Everything that moves uses transform or opacity, and every box has its size up
 * front, so the page never shifts. The whole picture links to the real study screen.
 */
export function ShowcaseStudyMock() {
  const t = useTranslations("home.videoShowcase.mock");
  const tTabs = useTranslations("videoStudy.tabs");
  const tControls = useTranslations("videoStudy.controls");
  const ref = useRef<HTMLDivElement>(null);
  const isWatched = useIsWatched(ref);
  const { scene, isStill, advance } = useShowcaseScene();
  const paused = !isWatched && "animation-paused";
  const lineIndex = LINE_OF_SCENE[scene];
  const line = SHOWCASE_LINES[lineIndex] ?? SHOWCASE_LINES[0];
  const translationKey = SHOWCASE_TRANSLATION_KEYS[lineIndex] ?? SHOWCASE_TRANSLATION_KEYS[0];

  // A scene lasts exactly as long as its progress bar takes to fill; the bar's end moves things on.
  const onProgressEnd = (event: AnimationEvent<HTMLElement>) => {
    if (event.target === event.currentTarget && !isStill) advance();
  };

  const scenePanelProps = { isStill, paused };

  return (
    <div ref={ref} className={cn("mx-auto w-full max-w-2xl min-w-0", IN_VIEW_SCALE)}>
      <Link
        href={VIDEO_STUDY_ROUTES.study(SHOWCASE_VIDEO.videoId)}
        aria-label={t("open")}
        className="group block rounded-dialog focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <div
          aria-hidden
          className="overflow-hidden rounded-dialog border border-border bg-canvas transition-transform duration-normal ease-standard group-hover:-translate-y-1 group-active:scale-98"
        >
          {/* Poster frame, with the caption the way the study screen lays it over the player. */}
          <div className="relative aspect-video overflow-hidden bg-fg">
            <LoopClip isPlaying={isWatched && !isStill} />
            <span className="absolute top-3 left-3 flex max-w-3/4 items-center gap-2 rounded-control bg-overlay px-2 py-1 text-xs font-semibold text-on-overlay">
              <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-danger" />
              <span className="truncate">{SHOWCASE_VIDEO.title}</span>
            </span>
            <span className="absolute top-1/2 left-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center">
              <span className={cn("absolute inset-0 animate-pulse-ring rounded-full bg-overlay", paused)} />
              <span className="relative grid size-14 place-items-center rounded-full bg-overlay text-on-overlay transition-transform duration-normal ease-emphasized group-hover:scale-110">
                <Icon icon={Play} size="md" />
              </span>
            </span>
            <div key={scene} className="absolute inset-x-4 bottom-5 grid justify-items-center">
              <p className="max-w-full rounded-control bg-overlay px-3 py-1.5 text-center text-on-overlay">
                <span className="flex flex-wrap justify-center gap-x-1 text-sm font-semibold sm:text-base">
                  {line?.words.map((word, index) => (
                    <span
                      key={`${word}-${index}`}
                      className={cn(!isStill && "animate-karaoke", KARAOKE_DELAYS[index])}
                    >
                      {word}
                    </span>
                  ))}
                </span>
                <span className="mt-0.5 block text-xs opacity-80">{t(translationKey)}</span>
              </p>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-1 bg-overlay">
              <div
                key={scene}
                onAnimationEnd={onProgressEnd}
                className={cn("h-full origin-left animate-scene-progress bg-brand", paused)}
              />
            </div>
          </div>

          {/* One row of player controls: time on the left, the study switches on the right. */}
          <div className="flex h-12 items-center gap-2 border-b border-border px-3">
            <span className="font-mono text-xs text-fg-muted tabular-nums">
              {formatClock(line?.startSeconds ?? 0)}
              <span className="text-fg-subtle"> / {formatClock(SHOWCASE_VIDEO.durationSeconds)}</span>
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              <span className={CHIP}>{tControls("rate", { rate: SHOWCASE_RATE })}</span>
              <span className={cn(CHIP, "border-brand text-fg-brand")}>
                <Icon icon={Repeat} size="sm" />
                <span className="hidden sm:inline">{tControls("loopSentence")}</span>
              </span>
              <span className={cn(CHIP, "border-brand text-fg-brand")}>
                <Icon icon={Languages} size="sm" />
                <span className="hidden sm:inline">{tControls("bilingual")}</span>
              </span>
            </span>
          </div>

          {/* The practice tabs; the one playing matches the lit card on the left. */}
          <div className="grid grid-cols-2 gap-1 border-b border-border bg-surface p-1.5">
            {SCENE_TABS.map(({ scene: tabScene, tab }) => (
              <span
                key={tab}
                className={cn(
                  "grid h-8 place-items-center truncate rounded-control px-2 text-xs font-semibold transition-colors duration-normal ease-standard",
                  tabScene === scene ? "bg-canvas text-fg ring-1 ring-border" : "text-fg-muted",
                )}
              >
                {tTabs(tab)}
              </span>
            ))}
          </div>

          <div key={scene} className={cn("h-44 sm:h-48", !isStill && "animate-fade-in")}>
            {scene === SHOWCASE_SCENES.DICTATION ? <DictationScene {...scenePanelProps} /> : null}
            {scene === SHOWCASE_SCENES.WORDS ? <WordsScene {...scenePanelProps} /> : null}
          </div>
        </div>
      </Link>
      <p className="mt-3 text-center text-xs text-fg-subtle">
        {t("credit", { channel: SHOWCASE_VIDEO.channel, license: SHOWCASE_VIDEO.license })}
      </p>
    </div>
  );
}
