/**
 * The recent videos older versions kept in this browser's localStorage. The library now lives on
 * the backend; this only reads what is left so it can be imported once, then removes it.
 */
export const LEGACY_RECENT_VIDEOS_KEY = "trellis.videoStudy.recentVideos";

export type LegacyRecentVideo = {
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
  language: string;
  openedAt: string;
};

function isEntry(value: unknown): value is LegacyRecentVideo {
  if (typeof value !== "object" || value === null) return false;
  const get = (key: string): unknown => Reflect.get(value, key);
  return (
    typeof get("videoId") === "string" &&
    typeof get("title") === "string" &&
    typeof get("channel") === "string" &&
    typeof get("durationSeconds") === "number" &&
    typeof get("language") === "string" &&
    typeof get("openedAt") === "string"
  );
}

export function readLegacyRecentVideos(): LegacyRecentVideo[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(LEGACY_RECENT_VIDEOS_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter(isEntry) : [];
  } catch {
    return [];
  }
}

export function clearLegacyRecentVideos(): void {
  try {
    window.localStorage.removeItem(LEGACY_RECENT_VIDEOS_KEY);
  } catch {
    // Storage blocked: nothing was kept there either.
  }
}
