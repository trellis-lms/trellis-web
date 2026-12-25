/*
 * Work this device still has to send, kept in the browser until the server confirms it, so a lost
 * connection or a reload sends it later.
 */

export function readPending<T>(key: string): T[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? (value as T[]) : [];
  } catch {
    return [];
  }
}

export function writePending<T>(key: string, items: readonly T[]) {
  try {
    if (items.length) window.localStorage.setItem(key, JSON.stringify(items));
    else window.localStorage.removeItem(key);
  } catch {
    // Private mode or a full store: the page still works, it only forgets across a reload.
  }
}
