/**
 * The video study's IndexedDB database: what the learner makes stays in this browser until sign-in
 * exists and the backend owns it (TL-7). One database, one object store per kind of record.
 */

export const STUDY_DATABASE = {
  NAME: "trellis-video-study",
  /** Bump with every new store; `onupgradeneeded` creates the stores that are missing. */
  VERSION: 2,
} as const;

export const STUDY_STORES = {
  /** Transcripts written by listening mode, keyed by `videoId`. */
  CAPTURED_TRANSCRIPTS: { name: "capturedTranscripts", keyPath: "videoId" },
  /** Sentences the learner saved to practise, keyed by `id`. */
  SAVED_SENTENCES: { name: "savedSentences", keyPath: "id" },
} as const;
export type StudyStore = (typeof STUDY_STORES)[keyof typeof STUDY_STORES];

const READ_ONLY: IDBTransactionMode = "readonly";
const READ_WRITE: IDBTransactionMode = "readwrite";

let database: Promise<IDBDatabase> | undefined;

export function isStudyDatabaseAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

function open(): Promise<IDBDatabase> {
  database ??= new Promise((resolve, reject) => {
    const opening = indexedDB.open(STUDY_DATABASE.NAME, STUDY_DATABASE.VERSION);
    opening.onupgradeneeded = () => {
      for (const store of Object.values(STUDY_STORES)) {
        if (!opening.result.objectStoreNames.contains(store.name)) {
          opening.result.createObjectStore(store.name, { keyPath: store.keyPath });
        }
      }
    };
    opening.onsuccess = () => {
      const connection = opening.result;
      // Another tab is deleting the database; an open connection here would hold that back.
      connection.onversionchange = () => {
        connection.close();
        database = undefined;
      };
      resolve(connection);
    };
    opening.onerror = () => {
      database = undefined;
      reject(opening.error ?? new Error("IndexedDB open failed"));
    };
  });
  return database;
}

function request<T>(operation: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(operation.error ?? new Error("IndexedDB request failed"));
  });
}

async function storeOf(store: StudyStore, mode: IDBTransactionMode): Promise<IDBObjectStore> {
  return (await open()).transaction(store.name, mode).objectStore(store.name);
}

/** Records are `unknown`: storage is outside the app's control, so callers check what they read. */
export async function readRecord(store: StudyStore, key: string): Promise<unknown> {
  return request<unknown>((await storeOf(store, READ_ONLY)).get(key));
}

export async function readAllRecords(store: StudyStore): Promise<unknown[]> {
  return request<unknown[]>((await storeOf(store, READ_ONLY)).getAll());
}

export async function writeRecord(store: StudyStore, record: object): Promise<void> {
  await request((await storeOf(store, READ_WRITE)).put(record));
}

export async function deleteRecord(store: StudyStore, key: string): Promise<void> {
  await request((await storeOf(store, READ_WRITE)).delete(key));
}

/** Closes any open handle and deletes the database so a signed-out browser keeps no study data. */
export async function deleteStudyDatabase(): Promise<void> {
  if (!isStudyDatabaseAvailable()) return;
  const current = database;
  database = undefined;
  if (current) {
    try {
      (await current).close();
    } catch {
      // Opening failed or handle is already closed; still proceed with deletion.
    }
  }
  await new Promise<void>((resolve) => {
    try {
      const deletion = indexedDB.deleteDatabase(STUDY_DATABASE.NAME);
      deletion.onsuccess = () => resolve();
      deletion.onerror = () => resolve();
      deletion.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });
}
