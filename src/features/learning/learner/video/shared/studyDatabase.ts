import { browserDatabase } from "@/shared/lib/browserDatabase";

/**
 * The video study's IndexedDB database: what the learner makes stays in this browser until sign-in
 * exists and the backend owns it (TL-7). One database, one object store per kind of record.
 */

export const STUDY_DATABASE = {
  NAME: "trellis-video-study",
  /** Bump with every new store. */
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

const database = browserDatabase({
  name: STUDY_DATABASE.NAME,
  version: STUDY_DATABASE.VERSION,
  stores: Object.values(STUDY_STORES),
});

export const isStudyDatabaseAvailable = database.isAvailable;

/** Records are `unknown`: storage is outside the app's control, so callers check what they read. */
export async function readRecord(store: StudyStore, key: string): Promise<unknown> {
  return database.run<unknown>(store.name, READ_ONLY, (target) => target.get(key));
}

export async function readAllRecords(store: StudyStore): Promise<unknown[]> {
  return database.run<unknown[]>(store.name, READ_ONLY, (target) => target.getAll());
}

export async function writeRecord(store: StudyStore, record: object): Promise<void> {
  await database.run(store.name, READ_WRITE, (target) => target.put(record));
}

export async function deleteRecord(store: StudyStore, key: string): Promise<void> {
  await database.run(store.name, READ_WRITE, (target) => target.delete(key));
}

/** Deletes the database so a signed-out browser keeps no study data. */
export const deleteStudyDatabase = database.destroy;
