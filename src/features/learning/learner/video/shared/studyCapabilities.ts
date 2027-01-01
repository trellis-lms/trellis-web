import { ON_DEVICE_ROUTES, OTHER_BROWSER_ROUTES } from "@/entities/appConfig/appConfig.constants";
import type { TranslationRouting } from "@/entities/appConfig/appConfig.types";
import { isTabAudioSupported } from "../capture/tabAudio";
import { isBrowserTranslationSupported } from "../translation/browserTranslator";

/** How listening mode can hear the video. Only Chromium on a computer can share a tab's audio. */
export const LISTENING_SOURCES = {
  TAB_AUDIO: "tabAudio",
  NONE: "none",
} as const;
export type ListeningSource = (typeof LISTENING_SOURCES)[keyof typeof LISTENING_SOURCES];

/** Where a machine translation is made: by what the browser can do and what the administrator allows. */
export const TRANSLATION_SOURCES = {
  ON_DEVICE: "onDevice",
  SERVER: "server",
  OFF: "off",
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
  /** The server may translate for this browser, at once or when its own translator cannot. */
  canUseServer: boolean;
  /** A translation made in this browser is saved for other learners. */
  sharesTranslations: boolean;
  /** Shadowing can record the learner's voice. */
  canRecordVoice: boolean;
  /** False until read in the browser; the server cannot know, so nothing should act on its guess. */
  isDetected: boolean;
};

/** What the server renders: the choices that need no browser API. */
export const UNDETECTED_CAPABILITIES: StudyCapabilities = {
  listening: LISTENING_SOURCES.NONE,
  translation: TRANSLATION_SOURCES.SERVER,
  canUseServer: true,
  sharesTranslations: true,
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

/**
 * The one place that joins what the browser can do with the administrator's routing. `translation`
 * comes in as what the browser itself has: a translator of its own, or only the server.
 */
export function routeStudyCapabilities(
  capabilities: StudyCapabilities,
  routing: TranslationRouting,
): StudyCapabilities {
  if (!capabilities.isDetected) return capabilities;
  const routed = { ...capabilities, sharesTranslations: routing.shareBrowserTranslations };
  if (capabilities.translation !== TRANSLATION_SOURCES.ON_DEVICE) {
    const isAllowed = routing.otherBrowsers === OTHER_BROWSER_ROUTES.SERVER;
    return {
      ...routed,
      translation: isAllowed ? TRANSLATION_SOURCES.SERVER : TRANSLATION_SOURCES.OFF,
      canUseServer: isAllowed,
    };
  }
  return {
    ...routed,
    translation:
      routing.onDevice === ON_DEVICE_ROUTES.SERVER_ONLY
        ? TRANSLATION_SOURCES.SERVER
        : TRANSLATION_SOURCES.ON_DEVICE,
    canUseServer: routing.onDevice !== ON_DEVICE_ROUTES.ON_DEVICE_ONLY,
  };
}

let detected: StudyCapabilities | undefined;
/** Reads the browser once. */
export function detectStudyCapabilities(): StudyCapabilities {
  if (typeof window === "undefined") return UNDETECTED_CAPABILITIES;
  detected ??= {
    listening: isTabAudioSupported() ? LISTENING_SOURCES.TAB_AUDIO : LISTENING_SOURCES.NONE,
    translation: isBrowserTranslationSupported() ? TRANSLATION_SOURCES.ON_DEVICE : TRANSLATION_SOURCES.SERVER,
    canUseServer: true,
    sharesTranslations: true,
    canRecordVoice:
      typeof MediaRecorder !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function",
    isDetected: true,
  };
  return detected;
}
