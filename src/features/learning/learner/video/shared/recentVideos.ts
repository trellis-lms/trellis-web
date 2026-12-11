/**
 * The videos this browser opened, newest first, for the library's "Recent videos". Kept in
 * localStorage until sign-in exists and the learner's history lives on the backend (TL-7).
 */
export const RECENT_VIDEOS_STORAGE_KEY = "trellis.videoStudy.recentVideos";
export const MAX_RECENT_VIDEOS = 12;
/** Same-tab writes do not fire `storage`, so the library listens for this as well. */
export const RECENT_VIDEOS_CHANGED_EVENT = "trellis:recent-videos-changed";

export type RecentVideoEntry = {
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
  /** Backend transcript to reopen; absent for samples, uploads and listening mode. */
  transcriptId: string | undefined;
  trackId: string | undefined;
  language: string;
  sentenceCount: number;
  shadowedCount: number;
  openedAt: string;
};

function isEntry(value: unknown): value is RecentVideoEntry {
  if (typeof value !== "object" || value === null) return false;
  const get = (key: string): unknown => Reflect.get(value, key);
  return (
    typeof get("videoId") === "string" &&
    typeof get("title") === "string" &&
    typeof get("channel") === "string" &&
    typeof get("durationSeconds") === "number" &&
    typeof get("language") === "string" &&
    typeof get("sentenceCount") === "number" &&
    typeof get("shadowedCount") === "number" &&
    typeof get("openedAt") === "string"
  );
}

export function readRecentVideos(): RecentVideoEntry[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(RECENT_VIDEOS_STORAGE_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter(isEntry) : [];
  } catch {
    return [];
  }
}

/** Moves the video to the front, replacing what was stored for it. */
export function rememberRecentVideo(entry: RecentVideoEntry): void {
  try {
    const others = readRecentVideos().filter((stored) => stored.videoId !== entry.videoId);
    const next = [entry, ...others].slice(0, MAX_RECENT_VIDEOS);
    window.localStorage.setItem(RECENT_VIDEOS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(RECENT_VIDEOS_CHANGED_EVENT));
  } catch {
    // Storage full or blocked: the library simply does not list this visit.
  }
}
