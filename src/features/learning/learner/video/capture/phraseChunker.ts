import { ASR_SAMPLE_RATE, CAPTURE_LIMITS } from "./capture.constants";
import { concat, resample, rms } from "./pcm";

const MS_PER_SECOND = 1000;

/** A stretch of tab audio ready for Whisper, placed on the video's timeline. */
export type AudioChunk = {
  /** 16 kHz mono. */
  audio: Float32Array;
  /** Video position where the chunk starts. */
  startMs: number;
  endMs: number;
  /** Playback rate while it was heard: one second of audio covers `rate` seconds of video. */
  rate: number;
};

/**
 * Cuts the live tab audio into phrase-sized chunks on the video's timeline. A chunk closes on a
 * pause once it is long enough, at the hard limit, or as soon as the audio stops matching the
 * player (pause, seek, rate change), so every chunk is one continuous run of the video.
 */
export class PhraseChunker {
  private parts: Float32Array[] = [];
  private sampleCount = 0;
  private sampleRate = 0;
  private startMs: number | undefined;
  private rate = 1;

  constructor(private readonly onChunk: (chunk: AudioChunk) => void) {}

  /**
   * One frame of audio as it arrives. `positionMs` is the player position now (the frame's end),
   * or `undefined` while the video is not playing, which closes the open chunk.
   */
  push(samples: Float32Array, sampleRate: number, positionMs: number | undefined, rate: number): void {
    if (positionMs === undefined) {
      this.flush();
      return;
    }
    const frameStartMs = positionMs - this.msOf(samples.length, sampleRate) * rate;
    if (this.startMs !== undefined) {
      const expectedMs = this.startMs + this.durationMs() * this.rate;
      if (
        rate !== this.rate ||
        sampleRate !== this.sampleRate ||
        Math.abs(frameStartMs - expectedMs) > CAPTURE_LIMITS.SEEK_TOLERANCE_MS
      ) {
        this.flush();
      }
    }
    if (this.startMs === undefined) {
      this.startMs = Math.max(0, frameStartMs);
      this.rate = rate;
      this.sampleRate = sampleRate;
    }
    this.parts.push(samples);
    this.sampleCount += samples.length;

    const durationMs = this.durationMs();
    if (durationMs >= CAPTURE_LIMITS.MAX_CHUNK_MS) this.flush();
    else if (durationMs >= CAPTURE_LIMITS.MIN_CHUNK_MS && this.endsQuiet()) this.flush();
  }

  /** The stretch of video heard so far in the chunk still being recorded. */
  openSpan(): { startMs: number; endMs: number } | undefined {
    if (this.startMs === undefined) return undefined;
    return { startMs: this.startMs, endMs: this.startMs + this.durationMs() * this.rate };
  }

  /** Sends what is buffered (when long enough to be worth transcribing) and starts over. */
  flush(): void {
    const startMs = this.startMs;
    const durationMs = this.durationMs();
    const parts = this.parts;
    const sampleRate = this.sampleRate;
    const rate = this.rate;
    this.parts = [];
    this.sampleCount = 0;
    this.startMs = undefined;
    if (startMs === undefined || durationMs < CAPTURE_LIMITS.MIN_FLUSH_MS) return;
    const audio = resample(concat(parts), sampleRate, ASR_SAMPLE_RATE);
    // A chunk of silence or near-silence makes Whisper invent words, so it is never sent.
    if (rms(audio) < CAPTURE_LIMITS.QUIET_RMS) return;
    this.onChunk({ audio, startMs, endMs: startMs + durationMs * rate, rate });
  }

  private durationMs(): number {
    return this.sampleRate === 0 ? 0 : this.msOf(this.sampleCount, this.sampleRate);
  }

  private msOf(samples: number, sampleRate: number): number {
    return (samples / sampleRate) * MS_PER_SECOND;
  }

  /** Whether the last `PAUSE_MS` of audio is quiet; frames are short, so only the tail is read. */
  private endsQuiet(): boolean {
    const needed = Math.ceil((CAPTURE_LIMITS.PAUSE_MS / MS_PER_SECOND) * this.sampleRate);
    const tail: Float32Array[] = [];
    let collected = 0;
    for (let index = this.parts.length - 1; index >= 0 && collected < needed; index -= 1) {
      const part = this.parts[index];
      if (!part) break;
      tail.unshift(part);
      collected += part.length;
    }
    const samples = concat(tail);
    return rms(samples, samples.length - needed) < CAPTURE_LIMITS.QUIET_RMS;
  }
}
