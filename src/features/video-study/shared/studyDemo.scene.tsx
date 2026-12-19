"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

/** What the mock study screen demonstrates, in the order its cards are listed. */
export const SHOWCASE_SCENES = { DICTATION: "dictation", WORDS: "words" } as const;
export type ShowcaseScene = (typeof SHOWCASE_SCENES)[keyof typeof SHOWCASE_SCENES];

const SCENE_ORDER: readonly ShowcaseScene[] = [SHOWCASE_SCENES.DICTATION, SHOWCASE_SCENES.WORDS];

/** The still frame for people who asked for no motion: the one with the most going on. */
const STILL_SCENE = SHOWCASE_SCENES.WORDS;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

type ShowcaseSceneValue = {
  scene: ShowcaseScene;
  /** True under `prefers-reduced-motion`: nothing loops, and the scene never changes. */
  isStill: boolean;
  /** Moves to the next scene; the mock calls it when the current scene's progress bar completes. */
  advance: () => void;
};

const ShowcaseSceneContext = createContext<ShowcaseSceneValue>({
  scene: STILL_SCENE,
  isStill: true,
  advance: () => {},
});

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const readReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;
const serverReducedMotion = () => false;

/** Shares the current scene between the mode cards and the mock, so the card for what plays lights up. */
export function ShowcaseSceneProvider({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState(0);
  const isStill = useSyncExternalStore(subscribeToReducedMotion, readReducedMotion, serverReducedMotion);
  const advance = useCallback(() => setIndex((current) => (current + 1) % SCENE_ORDER.length), []);
  const scene = isStill ? STILL_SCENE : (SCENE_ORDER[index] ?? SHOWCASE_SCENES.DICTATION);
  return <ShowcaseSceneContext value={{ scene, isStill, advance }}>{children}</ShowcaseSceneContext>;
}

export function useShowcaseScene(): ShowcaseSceneValue {
  return useContext(ShowcaseSceneContext);
}
