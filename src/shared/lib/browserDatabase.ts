/**
 * The small part of IndexedDB the app uses: a database that opens on first use and creates the
 * stores it is missing, and one request per transaction.
 */
export type BrowserStore = {
  name: string;
  /** Left out, the key is given with each write. */
  keyPath?: string;
};

export function browserDatabase({
  name,
  version,
  stores,
}: {
  name: string;
  /** Bump with every new store; `onupgradeneeded` creates the stores that are missing. */
  version: number;
  stores: readonly BrowserStore[];
}) {
  let database: Promise<IDBDatabase> | undefined;

  const isAvailable = () => typeof indexedDB !== "undefined";

  function open(): Promise<IDBDatabase> {
    database ??= new Promise<IDBDatabase>((resolve, reject) => {
      const opening = indexedDB.open(name, version);
      opening.onupgradeneeded = () => {
        for (const store of stores) {
          if (!opening.result.objectStoreNames.contains(store.name)) {
            opening.result.createObjectStore(
              store.name,
              store.keyPath ? { keyPath: store.keyPath } : undefined,
            );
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
      opening.onerror = () => reject(opening.error ?? new Error("IndexedDB open failed"));
    }).catch((error: unknown) => {
      database = undefined;
      throw error;
    });
    return database;
  }

  /** Resolves once the transaction commits, so a write the quota refuses rejects here. */
  async function run<T>(
    store: string,
    mode: IDBTransactionMode,
    operate: (target: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    const transaction = (await open()).transaction(store, mode);
    return new Promise((resolve, reject) => {
      const operation = operate(transaction.objectStore(store));
      const fail = () => reject(transaction.error ?? new Error("IndexedDB request failed"));
      transaction.oncomplete = () => resolve(operation.result);
      transaction.onerror = fail;
      transaction.onabort = fail;
    });
  }

  /** Closes any open handle and deletes the database. */
  async function destroy(): Promise<void> {
    if (!isAvailable()) return;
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
        const deletion = indexedDB.deleteDatabase(name);
        deletion.onsuccess = () => resolve();
        deletion.onerror = () => resolve();
        deletion.onblocked = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  return { isAvailable, run, destroy };
}
