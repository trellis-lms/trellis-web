import {
  STUDY_STORES,
  deleteRecord,
  isStudyDatabaseAvailable,
  readAllRecords,
  writeRecord,
} from "../shared/studyDatabase";

/**
 * A sentence the learner kept to practise. Stored in this browser (IndexedDB) until sign-in exists;
 * then it belongs on the backend with the learner's other study data.
 */
export type SavedSentence = {
  /** `<videoId>:<startMs>`: one sentence of one video is saved once. */
  id: string;
  videoId: string;
  language: string;
  startMs: number;
  endMs: number;
  text: string;
  /** The translation shown when it was saved, as a hint during practice. */
  translation: string | undefined;
  savedAt: string;
};

export function savedSentenceId(videoId: string, startMs: number): string {
  return `${videoId}:${startMs}`;
}

function toSavedSentence(value: unknown): SavedSentence | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const read = (key: string): unknown => Reflect.get(value, key);
  const [id, videoId, language, startMs, endMs, text, translation, savedAt] = [
    read("id"),
    read("videoId"),
    read("language"),
    read("startMs"),
    read("endMs"),
    read("text"),
    read("translation"),
    read("savedAt"),
  ];
  if (
    typeof id !== "string" ||
    typeof videoId !== "string" ||
    typeof language !== "string" ||
    typeof startMs !== "number" ||
    typeof endMs !== "number" ||
    typeof text !== "string" ||
    typeof savedAt !== "string"
  ) {
    return undefined;
  }
  return {
    id,
    videoId,
    language,
    startMs,
    endMs,
    text,
    translation: typeof translation === "string" ? translation : undefined,
    savedAt,
  };
}

/** The video's saved sentences in timeline order; empty when IndexedDB is unavailable. */
export async function readSavedSentences(videoId: string): Promise<SavedSentence[]> {
  if (!isStudyDatabaseAvailable()) return [];
  try {
    const records = await readAllRecords(STUDY_STORES.SAVED_SENTENCES);
    return records
      .map(toSavedSentence)
      .filter((sentence): sentence is SavedSentence => sentence?.videoId === videoId)
      .sort((left, right) => left.startMs - right.startMs);
  } catch {
    return [];
  }
}

export async function writeSavedSentence(sentence: SavedSentence): Promise<void> {
  if (!isStudyDatabaseAvailable()) return;
  await writeRecord(STUDY_STORES.SAVED_SENTENCES, sentence);
}

export async function deleteSavedSentence(id: string): Promise<void> {
  if (!isStudyDatabaseAvailable()) return;
  await deleteRecord(STUDY_STORES.SAVED_SENTENCES, id);
}
