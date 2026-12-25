"use client";

import { useCallback, useEffect, useState } from "react";
import { useLatest } from "@/shared/hooks/useLatest";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { createTranslator, translatorAvailability, type BrowserTranslator } from "./browserTranslator";
import {
  TRANSLATION_BATCH_SIZE,
  TRANSLATION_STATUSES,
  type TranslationStatus,
} from "./translation.constants";
import { useStudyCapabilities } from "../hooks/useStudyCapabilities";
import { translateOnServerInstead, TRANSLATION_SOURCES } from "../shared/studyCapabilities";

/** Translations already made in this page load, so switching languages back and forth is instant. */
const translated = new Map<string, string>();
/** One translator per language pair; creating one can mean downloading a language pack. */
const translators = new Map<string, Promise<BrowserTranslator>>();

const NOT_ALLOWED = "NotAllowedError";

const pairKey = (source: string, target: string) => `${source}>${target}`;
const textKey = (pair: string, text: string) => `${pair}|${text}`;

export type BrowserTranslation = {
  status: TranslationStatus;
  /** Language-pack download, 0..1, while `status` is downloading. */
  progress: number;
  /** One entry per source segment; an empty text marks a sentence not translated yet. */
  segments: readonly TranscriptSegment[] | undefined;
  done: number;
  /** Starts the language-pack download; call it from a click, as Chrome requires. */
  download: () => void;
};

/**
 * Translates a transcript in the browser, sentence by sentence, when `target` is set. New
 * sentences (listening mode adds them while the video plays) are translated as they arrive.
 */
export function useBrowserTranslation(
  segments: readonly TranscriptSegment[],
  source: string | undefined,
  target: string | undefined,
  /** Called with the full translation once every sentence is translated, e.g. to save it. */
  onComplete?: (translated: readonly TranscriptSegment[]) => void,
): BrowserTranslation {
  const onCompleteRef = useLatest(onComplete);
  const onDevice = useStudyCapabilities().translation === TRANSLATION_SOURCES.ON_DEVICE;
  const [status, setStatus] = useState<TranslationStatus>(TRANSLATION_STATUSES.IDLE);
  const [progress, setProgress] = useState(0);
  // Bumped after each batch so the render below reads the shared cache again.
  const [revision, setRevision] = useState(0);

  const download = useCallback(() => {
    if (!source || !target) return;
    const pair = pairKey(source, target);
    if (!translators.has(pair)) {
      // Created inside the click itself, while Chrome still counts it as the learner's gesture.
      const created = createTranslator(source, target, setProgress);
      translators.set(pair, created);
      created.catch(() => translators.delete(pair));
    }
    setStatus(TRANSLATION_STATUSES.DOWNLOADING);
    setRevision((value) => value + 1);
  }, [source, target]);

  // The Translator API is an external system: create, translate and release it here.
  useEffect(() => {
    if (!target || !source) return undefined;
    if (!onDevice) return undefined;
    const abort = new AbortController();
    const pair = pairKey(source, target);
    const missing = [...new Set(segments.map((segment) => segment.text))].filter(
      (text) => !translated.has(textKey(pair, text)),
    );

    async function run(sourceLanguage: string, targetLanguage: string) {
      const availability = await translatorAvailability(sourceLanguage, targetLanguage);
      if (abort.signal.aborted) return;
      if (availability === undefined) {
        translateOnServerInstead();
        return;
      }
      if (availability === "unavailable") {
        setStatus(TRANSLATION_STATUSES.UNAVAILABLE);
        return;
      }
      if (missing.length === 0) {
        setStatus(TRANSLATION_STATUSES.READY);
        return;
      }
      let translator = translators.get(pair);
      if (availability !== "available" && !translator && !navigator.userActivation.isActive) {
        setStatus(TRANSLATION_STATUSES.NEEDS_DOWNLOAD);
        return;
      }
      if (availability !== "available") setStatus(TRANSLATION_STATUSES.DOWNLOADING);
      if (!translator) {
        translator = createTranslator(sourceLanguage, targetLanguage, setProgress);
        translators.set(pair, translator);
        // A failed creation (no user gesture) must be retried next time.
        translator.catch(() => translators.delete(pair));
      }
      const ready = await translator;
      setStatus(TRANSLATION_STATUSES.TRANSLATING);
      for (let index = 0; index < missing.length; index += 1) {
        if (abort.signal.aborted) return;
        const text = missing[index] ?? "";
        translated.set(textKey(pair, text), await ready.translate(text, { signal: abort.signal }));
        if ((index + 1) % TRANSLATION_BATCH_SIZE === 0) setRevision((value) => value + 1);
      }
      setRevision((value) => value + 1);
      setStatus(TRANSLATION_STATUSES.READY);
      onCompleteRef.current?.(
        segments.map((segment) => ({
          startMs: segment.startMs,
          endMs: segment.endMs,
          text: translated.get(textKey(pair, segment.text)) ?? "",
        })),
      );
    }

    run(source, target).catch((error: unknown) => {
      if (abort.signal.aborted) return;
      // Chrome refuses a language-pack download without a fresh click, even right after one
      // (the gesture can expire while availability is checked); a button then asks for it.
      setStatus(
        error instanceof DOMException && error.name === NOT_ALLOWED
          ? TRANSLATION_STATUSES.NEEDS_DOWNLOAD
          : TRANSLATION_STATUSES.FAILED,
      );
    });
    return () => abort.abort();
    // `revision` restarts the run after `download` created the translator.
  }, [segments, source, target, revision, onCompleteRef, onDevice]);

  if (!target || !source)
    return { status: TRANSLATION_STATUSES.IDLE, progress: 0, segments: undefined, done: 0, download };
  if (!onDevice) {
    return { status: TRANSLATION_STATUSES.UNSUPPORTED, progress: 0, segments: undefined, done: 0, download };
  }
  const pair = pairKey(source, target);
  const output = segments.map((segment) => ({
    ...segment,
    words: undefined,
    text: translated.get(textKey(pair, segment.text)) ?? "",
  }));
  return {
    status,
    progress,
    segments: output,
    done: output.filter((segment) => segment.text.length > 0).length,
    download,
  };
}
