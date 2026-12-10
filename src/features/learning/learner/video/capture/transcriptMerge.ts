import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { NON_SPEECH_PATTERN, SILENCE_HALLUCINATIONS } from "./capture.constants";
import type { AsrPhrase } from "./asr.messages";
import type { AudioChunk } from "./phraseChunker";

const MS_PER_SECOND = 1000;
/** Shortest segment kept, so a phrase whose times collapsed still has a range to loop. */
const MIN_SEGMENT_MS = 300;

type ChunkSpan = Pick<AudioChunk, "startMs" | "endMs" | "rate">;

const PUNCTUATION = /[^\p{L}\p{N}\s]/gu;

function isSilenceHallucination(phrases: readonly AsrPhrase[]): boolean {
  if (phrases.length !== 1) return false;
  const normalized = (phrases[0]?.text ?? "").replace(PUNCTUATION, "").trim().toLowerCase();
  return SILENCE_HALLUCINATIONS.includes(normalized);
}

/** Whisper's phrases, moved from chunk time onto the video's timeline. */
export function toSegments(chunk: ChunkSpan, phrases: readonly AsrPhrase[]): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  if (isSilenceHallucination(phrases)) return segments;
  for (const phrase of phrases) {
    const text = phrase.text.trim();
    if (text.length === 0 || NON_SPEECH_PATTERN.test(text)) continue;
    const startMs = Math.round(chunk.startMs + phrase.startSeconds * MS_PER_SECOND * chunk.rate);
    const rawEndMs =
      phrase.endSeconds === undefined
        ? chunk.endMs
        : Math.round(chunk.startMs + phrase.endSeconds * MS_PER_SECOND * chunk.rate);
    const endMs = Math.max(Math.min(rawEndMs, chunk.endMs), startMs + MIN_SEGMENT_MS);
    if (startMs >= chunk.endMs) continue;
    segments.push({ startMs, endMs, text });
  }
  return segments;
}

/**
 * Replaces whatever an earlier pass heard in the chunk's span with the new segments, so listening
 * to a part again (after a seek back) overwrites it instead of duplicating it.
 */
export function mergeSegments(
  existing: readonly TranscriptSegment[],
  chunk: ChunkSpan,
  incoming: readonly TranscriptSegment[],
): TranscriptSegment[] {
  const kept = existing.filter((segment) => {
    const middle = (segment.startMs + segment.endMs) / 2;
    return middle < chunk.startMs || middle >= chunk.endMs;
  });
  return [...kept, ...incoming].sort((left, right) => left.startMs - right.startMs);
}
