
import type { CacheEntry } from '../../models/CacheEntry';
import {
  TOOL_METADATA_STORE,
  getRecord,
  putRecord,
  deleteRecord,
  getAllByIndex,
  getDatabase,
} from './IndexedDbService';

/**
 * Application-level cache API. Nothing outside services/cache/ should touch
 * IndexedDB directly. All methods degrade gracefully (never throw) so a
 * cache failure can never break scanning.
 */

function toolKey(codebaseId: string, toolPath: string): string {
  return `${codebaseId}::${toolPath}`;
}

function isValidCacheEntry(value: unknown): value is CacheEntry {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const entry = value as Partial<CacheEntry>;
  return (
    typeof entry.id === 'string' &&
    typeof entry.codebaseId === 'string' &&
    typeof entry.toolPath === 'string' &&
    typeof entry.toolName === 'string' &&
    typeof entry.description === 'string' &&
    typeof entry.readme === 'string' &&
    typeof entry.readmeSource === 'string' &&
    (typeof entry.metadataVersion === 'string' || entry.metadataVersion === null)
  );
}

/** Attempts to open the database once; used to surface a one-time "cache unavailable" warning. */
export async function isCacheAvailable(): Promise<boolean> {
  try {
    await getDatabase();
    return true;
  } catch {
    return false;
  }
}

export async function getTool(codebaseId: string, toolPath: string): Promise<CacheEntry | null> {
  try {
    const entry = await getRecord<unknown>(TOOL_METADATA_STORE, toolKey(codebaseId, toolPath));
    if (!isValidCacheEntry(entry)) {
      return null;
    }
    return entry;
  } catch (error) {
    console.warn('[ToolHub][Cache] Failed to read cache entry; treating as a miss.', error);
    return null;
  }
}

export async function saveTool(entry: CacheEntry): Promise<void> {
  try {
    await putRecord(TOOL_METADATA_STORE, entry);
  } catch (error) {
    console.warn('[ToolHub][Cache] Failed to save cache entry.', error);
  }
}

export async function deleteTool(codebaseId: string, toolPath: string): Promise<void> {
  try {
    await deleteRecord(TOOL_METADATA_STORE, toolKey(codebaseId, toolPath));
  } catch (error) {
    console.warn('[ToolHub][Cache] Failed to delete cache entry.', error);
  }
}

/** Alias kept for API-shape parity with the spec; identical to deleteTool. */
export const clearTool = deleteTool;

export async function hasTool(codebaseId: string, toolPath: string): Promise<boolean> {
  return (await getTool(codebaseId, toolPath)) !== null;
}

export async function getToolsForCodebase(codebaseId: string): Promise<CacheEntry[]> {
  try {
    const entries = await getAllByIndex<unknown>(TOOL_METADATA_STORE, 'codebaseId', codebaseId);
    return entries.filter(isValidCacheEntry);
  } catch (error) {
    console.warn('[ToolHub][Cache] Failed to list cached tools for codebase.', error);
    return [];
  }
}
