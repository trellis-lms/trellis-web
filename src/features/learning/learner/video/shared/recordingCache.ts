/**
 * Where the learner's shadowing recordings live.
 *
 * STORAGE POLICY (owner decision, TL-7): recordings are NOT uploaded anywhere. Every take is held
 * in this in-memory cache for the study visit and deleted when the learner is done with it:
 *   - when they rate the attempt (the end of listen, repeat, compare),
 *   - when they discard it or record a new one,
 *   - when they leave the video (`clearRecordings`),
 *   - and, as a backstop for a tab left open, `RECORDING_TTL_MS` after it was recorded.
 *
 * FUTURE ADMIN FLAG: storing takes in Cloudflare R2 (so a teacher can listen, or a learner can come
 * back to them) costs storage for every take, so it must stay off unless an admin turns it on. The
 * plan is a server-side feature flag, for example `videoRecordingStorage` (owner: admin, default
 * off), exposed to the browser through app-config:
 *   - flag ON:  after `putRecording`, upload the blob to R2 through a backend-issued presigned URL
 *               and keep only the object key in the learner's study data; this module then stops
 *               deleting on rating and leaves retention to the backend's lifecycle rule;
 *   - flag OFF: exactly the behaviour below (cache, then delete).
 * Nothing in this file talks to R2 today; `RECORDING_STORAGE` names the two modes so the branch has
 * one place to go.
 */
export const RECORDING_STORAGE = {
  /** In-memory for the visit, deleted when done. The only mode implemented. */
  CACHE: "cache",
  /** Uploaded to R2. Not implemented: needs the admin flag and a backend upload endpoint. */
  R2: "r2",
} as const;
export type RecordingStorage = (typeof RECORDING_STORAGE)[keyof typeof RECORDING_STORAGE];

/** The mode in effect. Read from the admin flag once it exists; until then always the cache. */
export const ACTIVE_RECORDING_STORAGE: RecordingStorage = RECORDING_STORAGE.CACHE;

/** A take nobody finished is dropped after this long, so a forgotten tab does not hold audio for hours. */
export const RECORDING_TTL_MS = 30 * 60 * 1000;

/**
 * A cached take. The cache owns the object URL: it is created when the take is stored and revoked
 * when the take is deleted, so a panel that remounts (another sentence and back, or React's
 * development double mount) can play the same take without managing its lifetime.
 */
export type CachedRecording = { url: string; durationMs: number; recordedAt: number };

const KEY_SEPARATOR = ":";
const cache = new Map<string, CachedRecording>();

/** One take per sentence of a video. */
export function recordingKey(videoId: string, startMs: number): string {
  return `${videoId}${KEY_SEPARATOR}${startMs}`;
}

function drop(key: string): void {
  const recording = cache.get(key);
  if (recording) URL.revokeObjectURL(recording.url);
  cache.delete(key);
}

function sweep(now: number): void {
  for (const [key, recording] of cache) {
    if (now - recording.recordedAt > RECORDING_TTL_MS) drop(key);
  }
}

/** Stores a take (replacing the sentence's previous one) and returns the URL to play it. */
export function putRecording(key: string, blob: Blob, durationMs: number): CachedRecording {
  const now = Date.now();
  sweep(now);
  drop(key);
  const recording = { url: URL.createObjectURL(blob), durationMs, recordedAt: now };
  cache.set(key, recording);
  return recording;
}

export function getRecording(key: string): CachedRecording | undefined {
  sweep(Date.now());
  return cache.get(key);
}

export function deleteRecording(key: string): void {
  drop(key);
}

/** Drops every take of a video; called when the learner leaves its study screen. */
export function clearRecordings(videoId: string): void {
  const prefix = `${videoId}${KEY_SEPARATOR}`;
  for (const key of [...cache.keys()]) {
    if (key.startsWith(prefix)) drop(key);
  }
}
