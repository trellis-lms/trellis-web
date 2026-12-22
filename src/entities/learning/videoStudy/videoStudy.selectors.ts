import { YOUTUBE_VIDEO_ID_PATTERN } from "@/shared/constants/youtube.constants";
import { ACTIVE_GRACE_MS } from "./videoStudy.constants";
import type { TimedWord, TranscriptSegment } from "./videoStudy.types";

/**
 * Index of the segment playing at `positionMs`, or -1 in the gap before the first segment and after
 * a segment has ended. Binary search on `startMs`: transcripts can hold thousands of segments and
 * this runs on every player poll.
 */
export function findActiveSegmentIndex(segments: readonly TranscriptSegment[], positionMs: number): number {
  let low = 0;
  let high = segments.length - 1;
  let found = -1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const segment = segments[middle];
    if (segment && segment.startMs <= positionMs) {
      found = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  const candidate = segments[found];
  if (!candidate || positionMs > candidate.endMs + ACTIVE_GRACE_MS) return -1;
  return found;
}

/** Index of the segment nearest at or after `positionMs`, for seeking from a timestamp. */
export function findSegmentAtOrAfter(segments: readonly TranscriptSegment[], positionMs: number): number {
  const index = segments.findIndex((segment) => segment.endMs >= positionMs);
  return index === -1 ? Math.max(0, segments.length - 1) : index;
}

export type TextToken = { text: string; isWord: boolean };

/** Building a segmenter is far costlier than using one, and a transcript tokenizes thousands of lines. */
const segmenters = new Map<string, Intl.Segmenter>();

function segmenterFor(language: string): Intl.Segmenter {
  let segmenter = segmenters.get(language);
  if (!segmenter) {
    segmenter = new Intl.Segmenter(language, { granularity: "word" });
    segmenters.set(language, segmenter);
  }
  return segmenter;
}

/**
 * Splits a sentence into words and the text between them with `Intl.Segmenter`, which also finds
 * word boundaries in languages written without spaces. Punctuation and spaces stay as non-word tokens
 * so the sentence can be rendered back exactly.
 */
/** The part of a language tag before the region: "zh" of "zh-TW". */
const baseLanguage = (tag: string) => tag.split("-")[0];

/** Whether the video says what a transcript in `language` shows; taken as true when nobody knows. */
export function isSpokenIn(source: { spokenLanguage?: string } | undefined, language: string): boolean {
  return !source?.spokenLanguage || baseLanguage(source.spokenLanguage) === baseLanguage(language);
}

export function tokenizeText(text: string, language: string): TextToken[] {
  const tokens: TextToken[] = [];
  for (const part of segmenterFor(language).segment(text)) {
    tokens.push({ text: part.segment, isWord: part.isWordLike === true });
  }
  return tokens;
}

const TYPOGRAPHIC_APOSTROPHE = /\u2019/g;
const TYPED_APOSTROPHE = "'";

/** Caption files often write "they\u2019re"; a keyboard writes "they're", and both are the same word. */
export function foldApostrophes(text: string): string {
  return text.replace(TYPOGRAPHIC_APOSTROPHE, TYPED_APOSTROPHE);
}

/** Words of a sentence only, in order. */
export function wordsOf(text: string, language: string): string[] {
  return tokenizeText(text, language)
    .filter((token) => token.isWord)
    .map((token) => token.text);
}

/**
 * Word timings for the karaoke highlight. A track with real word timings uses them; otherwise the
 * segment's duration is shared out by character count, which is only an estimate.
 */
export function wordTimings(segment: TranscriptSegment, language: string): TimedWord[] {
  if (segment.words && segment.words.length > 0) return segment.words;
  const words = wordsOf(segment.text, language);
  const totalCharacters = words.reduce((sum, word) => sum + word.length, 0);
  if (totalCharacters === 0) return [];
  const duration = segment.endMs - segment.startMs;
  let cursor = segment.startMs;
  return words.map((word) => {
    const end = cursor + (duration * word.length) / totalCharacters;
    const timed = { text: word, startMs: cursor, endMs: end };
    cursor = end;
    return timed;
  });
}

/** Index of the word being spoken at `positionMs`, or -1 before the first one. */
export function activeWordIndex(timings: readonly TimedWord[], positionMs: number): number {
  let found = -1;
  timings.forEach((word, index) => {
    if (word.startMs <= positionMs) found = index;
  });
  return found;
}

const WATCH_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"];
const SHORT_HOST = "youtu.be";
const PATH_PREFIXES_WITH_ID = ["shorts", "embed", "live", "v"];
const WATCH_PATH = "/watch";
const VIDEO_QUERY_KEY = "v";

/**
 * The 11-character id from a watch link, `youtu.be`, Shorts, embed or live URL, or from a bare id.
 * Returns `undefined` for anything else; the caller shows the validation message.
 */
export function parseYoutubeVideoId(input: string): string | undefined {
  const value = input.trim();
  if (YOUTUBE_VIDEO_ID_PATTERN.test(value)) return value;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return undefined;
  }
  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split("/").filter(Boolean);
  let candidate: string | undefined;
  if (host === SHORT_HOST) {
    candidate = segments[0];
  } else if (WATCH_HOSTS.includes(host)) {
    if (url.pathname === WATCH_PATH) {
      candidate = url.searchParams.get(VIDEO_QUERY_KEY) ?? undefined;
    } else if (PATH_PREFIXES_WITH_ID.includes(segments[0] ?? "")) {
      candidate = segments[1];
    }
  }
  return candidate && YOUTUBE_VIDEO_ID_PATTERN.test(candidate) ? candidate : undefined;
}
