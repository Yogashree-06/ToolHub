const CACHE_LOGGING_ENABLED = true;

export type CacheLogStatus = 'HIT' | 'MISS' | 'MODIFIED' | 'DELETED';

/** Lightweight, easily-disabled console logging for cache decisions. Never logs file contents. */
export function logCache(status: CacheLogStatus, path: string): void {
  if (!CACHE_LOGGING_ENABLED) {
    return;
  }
  console.log(`[ToolHub][Cache] ${status} ${path}`);
}
