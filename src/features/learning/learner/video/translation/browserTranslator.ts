/** Typed access to the browser's Translator API, which TypeScript's DOM library does not declare yet. */

export type TranslatorAvailability = "available" | "downloadable" | "downloading" | "unavailable";

export type BrowserTranslator = {
  translate: (text: string, options?: { signal?: AbortSignal }) => Promise<string>;
  destroy: () => void;
};

type DownloadMonitor = {
  addEventListener: (type: "downloadprogress", listener: (event: { loaded: number }) => void) => void;
};

type TranslatorFactory = {
  availability: (pair: { sourceLanguage: string; targetLanguage: string }) => Promise<TranslatorAvailability>;
  create: (options: {
    sourceLanguage: string;
    targetLanguage: string;
    signal?: AbortSignal;
    monitor?: (monitor: DownloadMonitor) => void;
  }) => Promise<BrowserTranslator>;
};

function factory(): TranslatorFactory | undefined {
  const candidate: unknown = Reflect.get(globalThis, "Translator");
  // Cast by hand: the shape is the WICG Translator API's, which has no TypeScript declaration.
  return typeof candidate === "function" && "availability" in candidate
    ? (candidate as unknown as TranslatorFactory)
    : undefined;
}

export function isBrowserTranslationSupported(): boolean {
  return factory() !== undefined;
}

export async function translatorAvailability(
  sourceLanguage: string,
  targetLanguage: string,
): Promise<TranslatorAvailability> {
  const api = factory();
  return api ? api.availability({ sourceLanguage, targetLanguage }) : "unavailable";
}

/**
 * Creates a translator for the pair. A missing language pack is downloaded first; `onProgress`
 * reports 0..1. Chrome asks for a recent user gesture before a download starts.
 *
 * No abort signal on purpose: the translator is shared for the whole page, and aborting the signal
 * given to `create` destroys the translator even after it was created.
 */
export async function createTranslator(
  sourceLanguage: string,
  targetLanguage: string,
  onProgress: (loaded: number) => void,
): Promise<BrowserTranslator> {
  const api = factory();
  if (!api) throw new Error("Translator API unavailable");
  return api.create({
    sourceLanguage,
    targetLanguage,
    monitor: (monitor) => monitor.addEventListener("downloadprogress", (event) => onProgress(event.loaded)),
  });
}
