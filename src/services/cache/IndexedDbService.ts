/**
 * Low-level IndexedDB access for ToolHubDB. This is the only module allowed
 * to touch the `indexedDB` global directly; application code goes through
 * services/cache/CacheService.ts and CodebaseIdentityService.ts instead.
 */

export const DATABASE_NAME = 'ToolHubDB';
export const DATABASE_VERSION = 1;

export const TOOL_METADATA_STORE = 'toolMetadata';
export const CODEBASES_STORE = 'codebases';

let dbPromise: Promise<IDBDatabase> | null = null;
let openDb: IDBDatabase | null = null;

/** Test-only: closes any open connection and forces the next getDatabase() call to reopen fresh. */
export function resetDatabaseConnectionForTests(): void {
  openDb?.close();
  openDb = null;
  dbPromise = null;
}

function isIndexedDbSupported(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbSupported()) {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(TOOL_METADATA_STORE)) {
        const store = db.createObjectStore(TOOL_METADATA_STORE, { keyPath: 'id' });
        store.createIndex('codebaseId', 'codebaseId', { unique: false });
        store.createIndex('toolPath', 'toolPath', { unique: false });
        store.createIndex('category', 'category', { unique: false });
      }

      if (!db.objectStoreNames.contains(CODEBASES_STORE)) {
        db.createObjectStore(CODEBASES_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      openDb = request.result;
      resolve(request.result);
    };
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
    request.onblocked = () => reject(new Error('IndexedDB open request was blocked.'));
  });
}

/** Lazily opens (and memoizes) the ToolHubDB connection. Throws if IndexedDB is unavailable. */
export function getDatabase(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = openDatabase().catch((error: unknown) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed.'));
  });
}

export async function getRecord<T>(storeName: string, key: string): Promise<T | undefined> {
  const db = await getDatabase();
  const tx = db.transaction(storeName, 'readonly');
  return requestToPromise(tx.objectStore(storeName).get(key)) as Promise<T | undefined>;
}

export async function putRecord<T>(storeName: string, value: T): Promise<void> {
  const db = await getDatabase();
  const tx = db.transaction(storeName, 'readwrite');
  await requestToPromise(tx.objectStore(storeName).put(value));
}

export async function deleteRecord(storeName: string, key: string): Promise<void> {
  const db = await getDatabase();
  const tx = db.transaction(storeName, 'readwrite');
  await requestToPromise(tx.objectStore(storeName).delete(key));
}

export async function getAllByIndex<T>(storeName: string, indexName: string, value: string): Promise<T[]> {
  const db = await getDatabase();
  const tx = db.transaction(storeName, 'readonly');
  const index = tx.objectStore(storeName).index(indexName);
  return requestToPromise(index.getAll(value)) as Promise<T[]>;
}

export async function getAllRecords<T>(storeName: string): Promise<T[]> {
  const db = await getDatabase();
  const tx = db.transaction(storeName, 'readonly');
  return requestToPromise(tx.objectStore(storeName).getAll()) as Promise<T[]>;
}
