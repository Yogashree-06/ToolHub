import { CODEBASES_STORE, getAllRecords, putRecord } from './IndexedDbService';
import { toErrorMessage } from '../../utils/errorUtils';

interface StoredCodebase {
  id: string;
  name: string;
  handle: FileSystemDirectoryHandle;
  lastUsedAt: number;
}

// In-memory fallback list of handles seen this session. IndexedDB persistence is what makes a
// codebase id survive a browser restart, but `isSameEntry()` matching doesn't itself require
// persistence, so keeping this list means re-selecting the same folder is still recognized
// within the current tab even if handle persistence isn't supported/hasn't completed yet.
const sessionCodebases: StoredCodebase[] = [];

/** Test-only: clears the in-session identity cache between test cases. */
export function resetCodebaseIdentityForTests(): void {
  sessionCodebases.length = 0;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `codebase-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function findMatch(candidates: StoredCodebase[], handle: FileSystemDirectoryHandle): Promise<string | null> {
  for (const candidate of candidates) {
    try {
      if (candidate.handle && (await candidate.handle.isSameEntry(handle))) {
        return candidate.id;
      }
    } catch {
      // A stored handle can become unusable (e.g. corrupted structured-clone); skip it.
    }
  }
  return null;
}

/**
 * Derives a stable identity for a selected codebase root so cache entries
 * survive across scans and browser restarts, without relying on absolute
 * filesystem paths (the File System Access API does not expose those).
 *
 * Strategy: modern Chromium browsers support storing FileSystemDirectoryHandle
 * objects directly in IndexedDB and comparing handles via `isSameEntry()`. We
 * keep a small "codebases" store mapping a random id to the directory handle
 * that produced it; on each selection we look for a previously stored handle
 * that `isSameEntry()` matches the freshly picked one and reuse its id,
 * otherwise mint a new one. If storing a handle isn't supported by the
 * browser, the id still works for the current session (see `sessionCodebases`
 * above) - it just won't be recognized as "the same codebase" after a restart.
 */
export async function resolveCodebaseId(handle: FileSystemDirectoryHandle): Promise<string> {
  const sessionMatch = await findMatch(sessionCodebases, handle);
  if (sessionMatch) {
    return sessionMatch;
  }

  let stored: StoredCodebase[] = [];
  try {
    stored = await getAllRecords<StoredCodebase>(CODEBASES_STORE);
  } catch (error) {
    console.warn('[ToolHub][Cache] Could not read stored codebases.', toErrorMessage(error));
  }

  const persistedMatch = await findMatch(stored, handle);
  if (persistedMatch) {
    sessionCodebases.push({ id: persistedMatch, name: handle.name, handle, lastUsedAt: Date.now() });
    return persistedMatch;
  }

  const id = generateId();
  sessionCodebases.push({ id, name: handle.name, handle, lastUsedAt: Date.now() });
  try {
    await putRecord<StoredCodebase>(CODEBASES_STORE, { id, name: handle.name, handle, lastUsedAt: Date.now() });
  } catch (error) {
    console.warn(
      '[ToolHub][Cache] This browser could not persist the folder handle; the cache will not ' +
        'be recognized as the same codebase after a restart.',
      toErrorMessage(error),
    );
  }
  return id;
}

