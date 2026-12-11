import { VIDEO_STUDY_LIMITS } from "./videoStudy.constants";
import type { TranscriptSegment } from "./videoStudy.types";

const TIMING_PATTERN =
  /(?:(\d{1,2}):)?(\d{1,2}):(\d{2})[.,](\d{1,3})\s*-->\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/;
const TAG_PATTERN = /<[^>]*>/g;
const BLOCK_SEPARATOR = /\r?\n\r?\n/;
const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MILLISECOND_DIGITS = 3;
const BYTE_ORDER_MARK = "\uFEFF";

function withoutByteOrderMark(content: string): string {
  return content.startsWith(BYTE_ORDER_MARK) ? content.slice(1) : content;
}

function toMs(hours: string | undefined, minutes: string, seconds: string, fraction: string): number {
  return (
    Number(hours ?? 0) * MS_PER_HOUR +
    Number(minutes) * MS_PER_MINUTE +
    Number(seconds) * MS_PER_SECOND +
    Number(fraction.padEnd(MILLISECOND_DIGITS, "0"))
  );
}

/**
 * Parses the text of a `.vtt` or `.srt` file into segments. Cue ids, `NOTE`/`STYLE` blocks and
 * styling tags are dropped. Cues that do not parse are skipped rather than failing the whole file.
 */
export function parseCaptionFile(content: string): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  for (const block of withoutByteOrderMark(content).split(BLOCK_SEPARATOR)) {
    const lines = block.split(/\r?\n/);
    const timingIndex = lines.findIndex((line) => TIMING_PATTERN.test(line));
    if (timingIndex === -1) continue;
    const match = TIMING_PATTERN.exec(lines[timingIndex] ?? "");
    if (!match) continue;
    const [, h1, m1 = "0", s1 = "0", f1 = "0", h2, m2 = "0", s2 = "0", f2 = "0"] = match;
    const text = lines
      .slice(timingIndex + 1)
      .join(" ")
      .replace(TAG_PATTERN, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) continue;
    const startMs = toMs(h1, m1, s1, f1);
    const endMs = toMs(h2, m2, s2, f2);
    segments.push({
      startMs,
      endMs: endMs > startMs ? endMs : startMs + VIDEO_STUDY_LIMITS.FALLBACK_CUE_MS,
      text,
    });
  }
  return segments.sort((left, right) => left.startMs - right.startMs);
}
