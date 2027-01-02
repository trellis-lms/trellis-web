/** The slice of the YouTube IFrame Player API this app uses (https://developers.google.com/youtube/iframe_api_reference). */
export type YtPlayerEvent = { target: YtPlayer; data: number };

export type YtPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setPlaybackRate: (rate: number) => void;
  getPlaybackRate: () => number;
  /** Not in the official reference; used only to read the caption track list, and optional by design. */
  getOption?: (module: string, option: string) => unknown;
  /** Undocumented like `getOption`; used only to switch the player's own captions off. */
  setOption?: (module: string, option: string, value: unknown) => void;
  destroy: () => void;
};

export type YtPlayerOptions = {
  events: {
    onReady: (event: YtPlayerEvent) => void;
    onStateChange: (event: YtPlayerEvent) => void;
    onError: (event: YtPlayerEvent) => void;
    /** Fires when a player module, such as captions, has loaded. */
    onApiChange: (event: YtPlayerEvent) => void;
  };
};

export type YtNamespace = {
  Player: new (element: HTMLIFrameElement, options: YtPlayerOptions) => YtPlayer;
};

declare global {
  // Global augmentation can only be declared with an interface.
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface Window {
    YT?: YtNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}
