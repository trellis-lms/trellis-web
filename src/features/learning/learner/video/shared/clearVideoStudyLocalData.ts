import { RECENT_VIDEOS_CHANGED_EVENT, RECENT_VIDEOS_STORAGE_KEY } from "./recentVideos";
import { deleteStudyDatabase } from "./studyDatabase";

const VIDEO_STUDY_STORAGE_PREFIX = "trellis.videoStudy.";
const LEGACY_LEARNER_KEY_STORAGE_KEY = "trellis.videoStudy.learnerKey";

/**
 * Removes all browser-local video study data (localStorage entries and IndexedDB) when a user
 * signs out so the next person on the same browser does not see the previous learner's history.
 */
export function clearVideoStudyLocalData(): void {
  if (typeof window !== "undefined") {
    try {
      const keysToRemove = new Set<string>([RECENT_VIDEOS_STORAGE_KEY, LEGACY_LEARNER_KEY_STORAGE_KEY]);
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (key?.startsWith(VIDEO_STUDY_STORAGE_PREFIX)) {
          keysToRemove.add(key);
        }
      }
      for (const key of keysToRemove) {
        window.localStorage.removeItem(key);
      }
      window.dispatchEvent(new Event(RECENT_VIDEOS_CHANGED_EVENT));
    } catch {
      // Storage blocked: nothing to clear in localStorage.
    }
  }
  void deleteStudyDatabase();
}
