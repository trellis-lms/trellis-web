"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_PLAYBACK_RATE,
  LOOP_END_TOLERANCE_MS,
  PLAYER_POLL_MS,
  PLAYER_STATES,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import {
  MISTAKE_PRACTICE_PATH,
  REVIEW_SESSION_PATH,
  VIDEO_LESSON_PATH,
  VIDEO_STUDY_PATH_SEGMENT,
  YOUTUBE_EMBED_PATH,
  YOUTUBE_HOSTS,
  YOUTUBE_IFRAME_API_URL,
  YOUTUBE_PLACEHOLDER_WIDTH,
  YOUTUBE_THUMBNAIL_FILES,
} from "@/shared/constants/youtube.constants";
import { useLatest } from "@/shared/hooks/useLatest";
import { thumbnailUrl } from "@/features/learning/shared/video/thumbnailUrl";
import { PHONE_QUERY } from "../shared/phone";
import type { YtNamespace, YtPlayer } from "./youtubePlayer.types";

const MS_PER_SECOND = 1000;
const IFRAME_ALLOW = "autoplay; encrypted-media; picture-in-picture; fullscreen";
const IFRAME_REFERRER_POLICY = "strict-origin-when-cross-origin";
const IFRAME_API_SCRIPT_ATTRIBUTE = "data-youtube-iframe-api";
const NAVIGATION_ENTRY = "navigation";
/** Pages whose document allows the player and the microphone. */
const FULL_POLICY_PATHS = [VIDEO_STUDY_PATH_SEGMENT, VIDEO_LESSON_PATH];
/** Pages whose document allows the player only, which is all they need from each other. */
const PLAYER_ONLY_PATHS = [REVIEW_SESSION_PATH, MISTAKE_PRACTICE_PATH];

function pathAfterLocale(pathname: string): string {
  const [, , ...segments] = pathname.split("/");
  return segments.join("/");
}

/**
 * A page reached by client-side navigation keeps the first document's policy, which may block the
 * player or the microphone. A document loaded at the current address always has the right one, so
 * loading it again never repeats.
 */
function documentHasPolicy(): boolean {
  const entry = performance.getEntriesByType(NAVIGATION_ENTRY)[0];
  if (!entry) return true;
  const loaded = pathAfterLocale(new URL(entry.name).pathname);
  const current = pathAfterLocale(window.location.pathname);
  if (loaded === current) return true;
  if (FULL_POLICY_PATHS.some((path) => loaded === path || loaded.startsWith(`${path}/`))) return true;
  return PLAYER_ONLY_PATHS.includes(loaded) && PLAYER_ONLY_PATHS.includes(current);
}

/** Loaded once per page: a second `<script>` would replace `window.YT` under a live player. */
let apiPromise: Promise<YtNamespace> | undefined;

function loadIframeApi(): Promise<YtNamespace> {
  if (!documentHasPolicy()) {
    window.location.reload();
    return new Promise(() => {});
  }
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise<YtNamespace>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
      else reject(new Error("YT missing after load"));
    };
    const script = document.createElement("script");
    script.src = YOUTUBE_IFRAME_API_URL;
    script.async = true;
    script.setAttribute(IFRAME_API_SCRIPT_ATTRIBUTE, "true");
    script.onerror = () => {
      apiPromise = undefined;
      reject(new Error("IFrame API blocked"));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

/** Player error codes (IFrame API reference) grouped by what the learner can do about them. */
export const PLAYER_ERROR_KINDS = {
  /** 101/150: the owner disabled embedding. */
  NOT_EMBEDDABLE: "notEmbeddable",
  /** 100: removed or private. */
  UNAVAILABLE: "unavailable",
  /** 152/153: the embed could not verify the host page (referrer or configuration). */
  CONFIGURATION: "configuration",
  /** The API script itself did not load (offline or blocked). */
  SCRIPT_BLOCKED: "scriptBlocked",
  OTHER: "other",
} as const;
export type PlayerErrorKind = (typeof PLAYER_ERROR_KINDS)[keyof typeof PLAYER_ERROR_KINDS];

const ERROR_CODE_KINDS: Record<number, PlayerErrorKind> = {
  100: PLAYER_ERROR_KINDS.UNAVAILABLE,
  101: PLAYER_ERROR_KINDS.NOT_EMBEDDABLE,
  150: PLAYER_ERROR_KINDS.NOT_EMBEDDABLE,
  152: PLAYER_ERROR_KINDS.CONFIGURATION,
  153: PLAYER_ERROR_KINDS.CONFIGURATION,
};

/** A video that is gone has no thumbnail: YouTube serves a tiny placeholder in its place. */
function isMissingVideo(videoId: string): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new window.Image();
    image.onload = () => resolve(image.naturalWidth <= YOUTUBE_PLACEHOLDER_WIDTH);
    // A blocked image says nothing about the video.
    image.onerror = () => resolve(false);
    image.src = thumbnailUrl(videoId, YOUTUBE_THUMBNAIL_FILES.FALLBACK);
  });
}

/** The player answers 101/150 for an id that does not exist too, so that answer is checked. */
async function playerErrorKind(videoId: string, code: number): Promise<PlayerErrorKind> {
  const kind = ERROR_CODE_KINDS[code] ?? PLAYER_ERROR_KINDS.OTHER;
  if (kind !== PLAYER_ERROR_KINDS.NOT_EMBEDDABLE) return kind;
  return (await isMissingVideo(videoId)) ? PLAYER_ERROR_KINDS.UNAVAILABLE : kind;
}

const CAPTIONS_MODULE = "captions";
const TRACK_OPTION = "track";

/** YouTube turns captions on by itself for viewers who had them on elsewhere, whatever the embed asks for. */
function hideCaptions(player: YtPlayer | undefined) {
  try {
    player?.setOption?.(CAPTIONS_MODULE, TRACK_OPTION, {});
  } catch {
    // Undocumented: without it the captions stay, and the exercise still works.
  }
}

/** On a phone, the learner asked for YouTube's own buttons (there is no fullscreen to give there). */
const YOUTUBE_BUTTONS_KEY = "trellis.video.youtubeButtons";

function prefersYouTubeButtons(): boolean {
  try {
    return window.localStorage.getItem(YOUTUBE_BUTTONS_KEY) !== null;
  } catch {
    return false;
  }
}

function embedUrl(videoId: string, startMs: number, hasControls: boolean): string {
  const params = new URLSearchParams({
    enablejsapi: "1",
    origin: window.location.origin,
    rel: "0",
    cc_load_policy: "0",
    playsinline: "1",
    start: String(Math.floor(startMs / MS_PER_SECOND)),
  });
  // The documented parameters: the video alone, its title and logo still as YouTube shows them.
  if (!hasControls) {
    params.set("controls", "0");
    params.set("disablekb", "1");
    params.set("fs", "0");
    params.set("iv_load_policy", "3");
  }
  return `${YOUTUBE_HOSTS.frame}${YOUTUBE_EMBED_PATH}${encodeURIComponent(videoId)}?${params.toString()}`;
}

/** `plays` is how many times `startMs..endMs` plays before the video pauses; `Infinity` loops until cleared. */
export type PlayerRange = { startMs: number; endMs: number; plays: number };

export const LOOP_FOREVER = Number.POSITIVE_INFINITY;

/** Where a playing video is right now, read from the player rather than the polled state. */
export type PlaybackSample = { positionMs: number; rate: number };

export type YouTubePlayerControls = {
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seekToMs: (positionMs: number) => void;
  setRate: (rate: number) => void;
  /** Plays a range, `plays` times, then pauses (or loops until `clearRange`). */
  playRange: (range: PlayerRange) => void;
  clearRange: () => void;
};

export type YouTubePlayerState = {
  isReady: boolean;
  isPlaying: boolean;
  positionMs: number;
  /** Total time the video has been playing in this visit, for the session summary. */
  watchedMs: number;
  rate: number;
  error: PlayerErrorKind | undefined;
  range: PlayerRange | undefined;
  durationMs: number;
};

/** What a phone's player offers in place of the buttons it was loaded without. */
export type PhonePlayer = {
  /** Where the browser cannot show the video in fullscreen: whether YouTube's buttons are on instead. */
  youtubeButtons: boolean;
  /** Reloads the player with or without them, at the same position. */
  setYoutubeButtons: (value: boolean) => void;
  /** Undefined where the browser has no fullscreen for an element (iPhone). */
  enterFullscreen: (() => void) | undefined;
};

/**
 * Owns one YouTube player. The hook builds the `<iframe>` itself (privacy-enhanced host, referrer
 * policy, no microphone in `allow`) and only then hands it to `YT.Player`, so the page controls
 * the attributes. `getCurrentTime` is read every `PLAYER_POLL_MS` while playing and not at all
 * while paused.
 */
export function useYouTubePlayer(
  videoId: string | undefined,
  /** Accessible name of the iframe, already translated. */
  frameTitle: string,
  {
    hidesCaptions = false,
    homeRange,
    plainOnPhone = false,
  }: {
    /** Keeps YouTube's own captions off, where they would give an answer away. */
    hidesCaptions?: boolean;
    /** The only part to play: the player's own button plays it too, and it waits at the start again after. */
    homeRange?: PlayerRange;
    /** On a phone, load the video without YouTube's buttons; the page must then offer its own. */
    plainOnPhone?: boolean;
  } = {},
): {
  /** Attach to the empty element the iframe is appended to. */
  containerRef: (element: HTMLDivElement | null) => void;
  state: YouTubePlayerState;
  controls: YouTubePlayerControls;
  getOption: (module: string, option: string) => unknown;
  /** Set when this player was loaded as a phone's. Turning the screen does not change it. */
  phone: PhonePlayer | undefined;
  /** `undefined` unless the video is playing; cheap enough to call for every audio frame. */
  samplePlayback: () => PlaybackSample | undefined;
} {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const playerRef = useRef<YtPlayer | undefined>(undefined);
  const rangeRef = useRef<PlayerRange | undefined>(undefined);
  const remainingPlaysRef = useRef(0);
  const pollRef = useRef<number | undefined>(undefined);

  const [isReady, setReady] = useState(false);
  const [isPlaying, setPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [watchedMs, setWatchedMs] = useState(0);
  const [rate, setRateState] = useState<number>(DEFAULT_PLAYBACK_RATE);
  const [error, setError] = useState<PlayerErrorKind | undefined>(undefined);
  const [range, setRangeState] = useState<PlayerRange | undefined>(undefined);
  const [durationMs, setDurationMs] = useState(0);
  const [isPhone, setPhone] = useState(false);
  const [youtubeButtons, setButtons] = useState(false);
  const [build, setBuild] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement | undefined>(undefined);
  const phoneRef = useRef(false);
  // Read once, when the player's place appears: turning the phone must not reload the player.
  const containerRef = useCallback(
    (element: HTMLDivElement | null) => {
      if (element) {
        phoneRef.current = plainOnPhone && window.matchMedia(PHONE_QUERY).matches;
        setPhone(phoneRef.current);
        setButtons(phoneRef.current && prefersYouTubeButtons());
      }
      setContainer(element);
    },
    [plainOnPhone],
  );
  /** Where the next player starts when this one is replaced by it. */
  const restartMsRef = useRef<number | undefined>(undefined);
  const rateRef = useLatest(rate);

  // Without YouTube's buttons nobody could turn its captions off again.
  const keepsCaptionsOff = hidesCaptions || (isPhone && !youtubeButtons);
  const hidesCaptionsRef = useLatest(keepsCaptionsOff);
  const homeRangeRef = useLatest(homeRange);
  useEffect(() => {
    if (keepsCaptionsOff) hideCaptions(playerRef.current);
  }, [keepsCaptionsOff]);

  const stopPolling = useCallback(() => {
    if (pollRef.current !== undefined) window.clearInterval(pollRef.current);
    pollRef.current = undefined;
  }, []);

  useEffect(() => {
    if (!container || !videoId) return undefined;
    let isCancelled = false;
    const iframe = document.createElement("iframe");
    const home = homeRangeRef.current;
    const restartMs = restartMsRef.current;
    restartMsRef.current = undefined;
    // A rebuilt player goes on with the range it had.
    if (restartMs === undefined) {
      rangeRef.current = home;
      remainingPlaysRef.current = home?.plays ?? 0;
    }
    const isPhoneNow = phoneRef.current;
    const wantsButtons = isPhoneNow && prefersYouTubeButtons();
    iframe.src = embedUrl(videoId, restartMs ?? home?.startMs ?? 0, !isPhoneNow || wantsButtons);
    iframeRef.current = iframe;
    iframe.setAttribute("aria-label", frameTitle);
    // The API writes the video's name into `title`, which the browser shows as a tooltip over the lesson.
    const titleObserver = new MutationObserver(() => {
      if (iframe.hasAttribute("title")) iframe.removeAttribute("title");
    });
    titleObserver.observe(iframe, { attributeFilter: ["title"] });
    iframe.allow = IFRAME_ALLOW;
    iframe.referrerPolicy = IFRAME_REFERRER_POLICY;
    iframe.className = "absolute inset-0 size-full border-0";
    container.appendChild(iframe);

    const poll = (player: YtPlayer) => {
      const position = Math.round(player.getCurrentTime() * MS_PER_SECOND);
      setPositionMs(position);
      setWatchedMs((total) => total + PLAYER_POLL_MS);
      const active = rangeRef.current;
      if (active && position >= active.endMs - LOOP_END_TOLERANCE_MS) {
        remainingPlaysRef.current -= 1;
        if (remainingPlaysRef.current > 0) {
          player.seekTo(active.startMs / MS_PER_SECOND, true);
        } else {
          player.pauseVideo();
          rangeRef.current = home;
          setRangeState(undefined);
          if (home) {
            remainingPlaysRef.current = home.plays;
            player.seekTo(home.startMs / MS_PER_SECOND, true);
          }
        }
      }
    };

    loadIframeApi()
      .then((yt) => {
        if (isCancelled) return;
        playerRef.current = new yt.Player(iframe, {
          events: {
            onReady: (event) => {
              if (!isCancelled) {
                setReady(true);
                setPositionMs(restartMs ?? Math.round(event.target.getCurrentTime() * MS_PER_SECOND));
                setDurationMs(Math.round(event.target.getDuration() * MS_PER_SECOND));
                if (rateRef.current !== DEFAULT_PLAYBACK_RATE) event.target.setPlaybackRate(rateRef.current);
              }
            },
            onStateChange: (event) => {
              const playing = event.data === PLAYER_STATES.PLAYING;
              setPlaying(playing);
              stopPolling();
              setDurationMs(Math.round(event.target.getDuration() * MS_PER_SECOND));
              if (playing && hidesCaptionsRef.current) hideCaptions(event.target);
              if (playing) pollRef.current = window.setInterval(() => poll(event.target), PLAYER_POLL_MS);
              else setPositionMs(Math.round(event.target.getCurrentTime() * MS_PER_SECOND));
            },
            onApiChange: (event) => {
              if (hidesCaptionsRef.current) hideCaptions(event.target);
            },
            onError: (event) => {
              void playerErrorKind(videoId, event.data).then((kind) => {
                if (!isCancelled) setError(kind);
              });
            },
          },
        });
      })
      .catch(() => {
        if (!isCancelled) setError(PLAYER_ERROR_KINDS.SCRIPT_BLOCKED);
      });

    return () => {
      isCancelled = true;
      stopPolling();
      titleObserver.disconnect();
      playerRef.current?.destroy();
      playerRef.current = undefined;
      iframe.remove();
      iframeRef.current = undefined;
      setReady(false);
      setPlaying(false);
    };
  }, [container, videoId, frameTitle, stopPolling, hidesCaptionsRef, homeRangeRef, build, rateRef]);

  const seekToMs = useCallback((target: number) => {
    playerRef.current?.seekTo(Math.max(0, target) / MS_PER_SECOND, true);
    setPositionMs(Math.max(0, target));
  }, []);

  const clearRange = useCallback(() => {
    rangeRef.current = undefined;
    setRangeState(undefined);
  }, []);

  const controls: YouTubePlayerControls = {
    play: () => playerRef.current?.playVideo(),
    pause: () => playerRef.current?.pauseVideo(),
    toggle: () => {
      const player = playerRef.current;
      if (!player) return;
      if (player.getPlayerState() === PLAYER_STATES.PLAYING) player.pauseVideo();
      else player.playVideo();
    },
    seekToMs,
    setRate: (next) => {
      playerRef.current?.setPlaybackRate(next);
      setRateState(next);
    },
    playRange: (next) => {
      rangeRef.current = next;
      remainingPlaysRef.current = next.plays;
      setRangeState(next);
      seekToMs(next.startMs);
      playerRef.current?.playVideo();
    },
    clearRange,
  };

  const getOption = useCallback((module: string, option: string): unknown => {
    try {
      return playerRef.current?.getOption?.(module, option);
    } catch {
      // `getOption` is undocumented and may throw or vanish; callers fall back to fixture tracks.
      return undefined;
    }
  }, []);

  const samplePlayback = useCallback((): PlaybackSample | undefined => {
    const player = playerRef.current;
    if (!player || player.getPlayerState() !== PLAYER_STATES.PLAYING) return undefined;
    return { positionMs: player.getCurrentTime() * MS_PER_SECOND, rate: player.getPlaybackRate() };
  }, []);

  const phone: PhonePlayer | undefined = isPhone
    ? {
        youtubeButtons,
        setYoutubeButtons: (value) => {
          try {
            if (value) window.localStorage.setItem(YOUTUBE_BUTTONS_KEY, "1");
            else window.localStorage.removeItem(YOUTUBE_BUTTONS_KEY);
          } catch {
            return;
          }
          restartMsRef.current = positionMs;
          setButtons(value);
          setBuild((count) => count + 1);
        },
        enterFullscreen: document.fullscreenEnabled
          ? () => void iframeRef.current?.requestFullscreen().catch(() => {})
          : undefined,
      }
    : undefined;

  return {
    containerRef,
    phone,
    state: { isReady, isPlaying, positionMs, watchedMs, rate, error, range, durationMs },
    controls,
    getOption,
    samplePlayback,
  };
}
