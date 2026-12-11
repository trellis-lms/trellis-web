/**
 * The browser's stand-in for the learner while the video routes have no sign-in (TL-7): a random
 * id kept in localStorage and sent with every practice answer, so the backend can group one
 * learner's answers and attach them to the account at sign-in. Remove with the login phase.
 */
export const LEARNER_KEY_STORAGE_KEY = "trellis.videoStudy.learnerKey";

export function learnerKey(): string {
  try {
    const stored = window.localStorage.getItem(LEARNER_KEY_STORAGE_KEY);
    if (stored) return stored;
    const created = crypto.randomUUID();
    window.localStorage.setItem(LEARNER_KEY_STORAGE_KEY, created);
    return created;
  } catch {
    // Storage blocked (private mode policies): a per-page id still groups this visit's answers.
    return crypto.randomUUID();
  }
}
