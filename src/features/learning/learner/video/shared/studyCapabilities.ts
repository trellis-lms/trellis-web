import { isTabAudioSupported } from "../capture/tabAudio";
import { isBrowserTranslationSupported } from "../translation/browserTranslator";

/** How listening mode can hear the video. Only Chromium on a computer can share a tab's audio. */
export const LISTENING_SOURCES = {
  TAB_AUDIO: "tabAudio",
  NONE: "none",
} as const;
export type ListeningSource = (typeof LISTENING_SOURCES)[keyof typeof LISTENING_SOURCES];

/** Where a machine translation is made: in the browser when it has a translator, else on the server. */
export const TRANSLATION_SOURCES = {
  ON_DEVICE: "onDevice",
  SERVER: "server",
} as const;
export type TranslationSource = (typeof TRANSLATION_SOURCES)[keyof typeof TRANSLATION_SOURCES];

/**
 * The best way this browser can do each part of video study. Decided by what the browser can do,
 * never by its device type: an iPad reports itself as a Mac, every iOS browser is WebKit whatever
 * its name, and a desktop Safari lacks the translator a desktop Chrome has. The transcript itself
 * always comes from the server, so it needs no entry here.
 */
export type StudyCapabilities = {
  listening: ListeningSource;
  translation: TranslationSource;
  /** Shadowing can record the learner's voice. */
  canRecordVoice: boolean;
  /** False until read in the browser; the server cannot know, so nothing should act on its guess. */
  isDetected: boolean;
};

/** What the server renders: the choices that need no browser API. */
export const UNDETECTED_CAPABILITIES: StudyCapabilities = {
  listening: LISTENING_SOURCES.NONE,
  translation: TRANSLATION_SOURCES.SERVER,
  canRecordVoice: false,
  isDetected: false,
};

/**
 * The browser has no way to hear the video itself (every phone and tablet browser), so the worker
 * should try the hosted caption service before YouTube, and a blocked YouTube leaves nothing to
 * offer here but a computer. False until detected, so a server render never asks for it.
 */
export function needsHostedCaptions(capabilities: StudyCapabilities): boolean {
  return capabilities.isDetected && capabilities.listening === LISTENING_SOURCES.NONE;
}

let detected: StudyCapabilities | undefined;
const listeners = new Set<() => void>();

export function subscribeToCapabilities(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** For a browser that declares a translator which turns out not to answer. */
export function translateOnServerInstead(): void {
  detected = { ...detectStudyCapabilities(), translation: TRANSLATION_SOURCES.SERVER };
  listeners.forEach((listener) => listener());
}

/** Reads the browser once; only a translator found not to answer changes this later. */
export function detectStudyCapabilities(): StudyCapabilities {
  if (typeof window === "undefined") return UNDETECTED_CAPABILITIES;
  detected ??= {
    listening: isTabAudioSupported() ? LISTENING_SOURCES.TAB_AUDIO : LISTENING_SOURCES.NONE,
    translation: isBrowserTranslationSupported() ? TRANSLATION_SOURCES.ON_DEVICE : TRANSLATION_SOURCES.SERVER,
    canRecordVoice:
      typeof MediaRecorder !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function",
    isDetected: true,
  };
  return detected;
}
