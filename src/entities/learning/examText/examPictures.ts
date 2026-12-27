/**
 * Pasted pictures, already shrunk, kept in this browser under `local-…` refs: the bytes as Blobs in
 * IndexedDB, keyed `draftId/ref`, while the text holds only the ref. Against the server they wait
 * here until the exam is saved, which uploads them and forgets them. In the sample they stay,
 * standing in for the server, so switching sample accounts keeps them.
 */
import { browserDatabase } from "@/shared/lib/browserDatabase";
import { LOCAL_IMAGE_PREFIX } from "./examImage";

export type StoredExamImage = { blob: Blob; width: number; height: number };

export type PictureBackend = {
  keys(): Promise<string[]>;
  get(key: string): Promise<unknown>;
  put(key: string, value: StoredExamImage): Promise<void>;
  delete(key: string): Promise<void>;
};

/** The drafts that are not one saved exam's: a new exam, and everything the sample writes. */
export const EXAM_DRAFT_SCOPES = { NEW: "new", SAMPLE: "sample", PRACTICE: "practice" } as const;

const DATABASE = { NAME: "trellis-exam-drafts", VERSION: 1, STORE: "exam-drafts" } as const;
const DRAFT_STORAGE_PREFIX = "trellis.examDraft.";
const KEY_SEPARATOR = "/";
const ID_LENGTH = 8;
const ID_RADIX = 36;

const randomId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(ID_LENGTH)), (byte) =>
    (byte % ID_RADIX).toString(ID_RADIX),
  ).join("");

const draftOf = (key: string) => key.slice(0, key.indexOf(KEY_SEPARATOR));
const refOf = (key: string) => key.slice(key.indexOf(KEY_SEPARATOR) + 1);

const isStoredImage = (value: unknown): value is StoredExamImage =>
  typeof value === "object" &&
  value !== null &&
  "blob" in value &&
  value.blob instanceof Blob &&
  "width" in value &&
  typeof value.width === "number" &&
  "height" in value &&
  typeof value.height === "number";

export function memoryPictureBackend(): PictureBackend {
  const records = new Map<string, StoredExamImage>();
  return {
    keys: async () => [...records.keys()],
    get: async (key) => records.get(key),
    put: async (key, value) => void records.set(key, value),
    delete: async (key) => void records.delete(key),
  };
}

function indexedPictureBackend(): PictureBackend {
  const database = browserDatabase({
    name: DATABASE.NAME,
    version: DATABASE.VERSION,
    stores: [{ name: DATABASE.STORE }],
  });
  return {
    keys: async () =>
      (await database.run(DATABASE.STORE, "readonly", (store) => store.getAllKeys())).map(String),
    get: (key) => database.run<unknown>(DATABASE.STORE, "readonly", (store) => store.get(key)),
    put: async (key, value) =>
      void (await database.run(DATABASE.STORE, "readwrite", (store) => store.put(value, key))),
    delete: async (key) =>
      void (await database.run(DATABASE.STORE, "readwrite", (store) => store.delete(key))),
  };
}

export function createExamPictureStore(persistent: PictureBackend) {
  const listeners = new Set<() => void>();
  let chosen: Promise<PictureBackend> | undefined;
  // A private window may refuse IndexedDB altogether; pictures then last as long as the page.
  const backend = () =>
    (chosen ??= persistent.keys().then(
      () => persistent,
      () => memoryPictureBackend(),
    ));
  const notify = () => {
    for (const listener of listeners) listener();
  };

  async function remove(matches: (key: string) => boolean): Promise<void> {
    try {
      const target = await backend();
      await Promise.all((await target.keys()).filter(matches).map((key) => target.delete(key)));
    } catch {
      // Forgetting only frees space; what stays is removed with its draft or harmlessly kept.
    }
    notify();
  }

  return {
    /** Keeps a picture; not ok when the browser has no room for it. */
    async save(draftId: string, image: StoredExamImage): Promise<{ ok: true; id: string } | { ok: false }> {
      const id = LOCAL_IMAGE_PREFIX + randomId();
      try {
        await (await backend()).put(`${draftId}${KEY_SEPARATOR}${id}`, image);
      } catch {
        return { ok: false };
      }
      notify();
      return { ok: true, id };
    },
    /** By ref alone: a tag copied into another exam still finds its picture. */
    async read(ref: string): Promise<StoredExamImage | undefined> {
      try {
        const target = await backend();
        const key = (await target.keys()).find((candidate) => refOf(candidate) === ref);
        const value = key ? await target.get(key) : undefined;
        return isStoredImage(value) ? value : undefined;
      } catch {
        return undefined;
      }
    },
    forget(refs: Iterable<string>): Promise<void> {
      const gone = new Set(refs);
      return remove((key) => gone.has(refOf(key)));
    },
    discardDraft: (draftId: string): Promise<void> => remove((key) => draftOf(key) === draftId),
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export const examPictures = createExamPictureStore(indexedPictureBackend());

const unstoredDrafts = new Map<string, string>();

/**
 * The id of the draft this tab is writing for `scope`. It lasts across a reload, and two tabs
 * never share one, so saving in one cannot discard the other's pictures.
 */
export function examDraftId(scope: string): string {
  const key = DRAFT_STORAGE_PREFIX + scope;
  try {
    const stored = window.sessionStorage.getItem(key);
    if (stored) return stored;
    const id = randomId();
    window.sessionStorage.setItem(key, id);
    return id;
  } catch {
    const id = unstoredDrafts.get(scope) ?? randomId();
    unstoredDrafts.set(scope, id);
    return id;
  }
}

/** A saved draft is over: what is written next for `scope` is a new one. */
export function endExamDraft(scope: string): void {
  unstoredDrafts.delete(scope);
  try {
    window.sessionStorage.removeItem(DRAFT_STORAGE_PREFIX + scope);
  } catch {
    // Storage blocked: the id only ever lived in memory.
  }
}
