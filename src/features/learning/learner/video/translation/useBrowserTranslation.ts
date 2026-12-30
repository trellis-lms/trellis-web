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
import { TRANSLATION_SOURCES } from "../shared/studyCapabilities";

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
  /** The language pair the status is about, or an empty text when nothing is translated. */
  pair: string;
  /**
   * Makes the translator for a target about to be shown. Chrome downloads a missing language pack
   * only during a user gesture, so call it in the event handler itself, before any `await`.
   */
  prepare: (target: string) => void;
  /** Starts the language-pack download; call it from a click, as Chrome requires. */
  download: () => void;
  /** Tries again after a failure or no answer; call it from a click too. */
  retry: () => void;
};

/**
 * Makes the translator of a pair unless there is one already. For a press that leads to the study
 * screen: a missing language pack downloads only from the press itself.
 */
export function prepareTranslator(
  source: string,
  target: string,
  onProgress: (loaded: number) => void = () => undefined,
): void {
  const pair = pairKey(source, target);
  if (source === target || translators.has(pair)) return;
  const created = createTranslator(source, target, onProgress);
  translators.set(pair, created);
  // A refused creation (no user gesture) must be tried again next time.
  created.catch(() => translators.delete(pair));
}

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
  // Kept with its pair, so that the status of the last language is never read as the next one's.
  const [state, setState] = useState<{ pair: string; status: TranslationStatus }>({
    pair: "",
    status: TRANSLATION_STATUSES.IDLE,
  });
  const [progress, setProgress] = useState(0);
  // Bumped after each batch so the render below reads the shared cache again.
  const [revision, setRevision] = useState(0);

  const prepare = useCallback(
    (targetLanguage: string) => {
      if (!source || source === targetLanguage) return;
      if (translators.has(pairKey(source, targetLanguage))) return;
      setProgress(0);
      prepareTranslator(source, targetLanguage, setProgress);
    },
    [source],
  );

  const download = useCallback(() => {
    if (!target) return;
    prepare(target);
    setRevision((value) => value + 1);
  }, [target, prepare]);

  const retry = useCallback(() => {
    if (!source || !target) return;
    const pair = pairKey(source, target);
    translators.delete(pair);
    setState({ pair: "", status: TRANSLATION_STATUSES.IDLE });
    download();
  }, [source, target, download]);

  // The Translator API is an external system: create, translate and release it here.
  useEffect(() => {
    if (!target || !source) return undefined;
    if (!onDevice) return undefined;
    const abort = new AbortController();
    const pair = pairKey(source, target);
    const missing = [...new Set(segments.map((segment) => segment.text))].filter(
      (text) => !translated.has(textKey(pair, text)),
    );

    const setStatus = (status: TranslationStatus) => setState({ pair, status });

    async function run(sourceLanguage: string, targetLanguage: string) {
      const availability = await translatorAvailability(sourceLanguage, targetLanguage);
      if (abort.signal.aborted) return;
      if (availability === undefined) {
        // Said, not worked around: the server translation uses the learner's daily limit.
        setStatus(TRANSLATION_STATUSES.NO_ANSWER);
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
        prepare(targetLanguage);
        translator = translators.get(pair);
      }
      const ready = await (translator as Promise<BrowserTranslator>);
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
  }, [segments, source, target, revision, onCompleteRef, onDevice, prepare]);

  const actions = { prepare, download, retry };
  const none = { progress: 0, segments: undefined, done: 0, pair: "", ...actions };
  if (!target || !source) return { status: TRANSLATION_STATUSES.IDLE, ...none };
  if (!onDevice) return { status: TRANSLATION_STATUSES.UNSUPPORTED, ...none };
  const pair = pairKey(source, target);
  const output = segments.map((segment) => ({
    ...segment,
    words: undefined,
    text: translated.get(textKey(pair, segment.text)) ?? "",
  }));
  return {
    status: state.pair === pair ? state.status : TRANSLATION_STATUSES.IDLE,
    progress,
    segments: output,
    done: output.filter((segment) => segment.text.length > 0).length,
    pair,
    ...actions,
  };
}
