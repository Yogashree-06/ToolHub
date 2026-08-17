import type { ToolCategory } from './ToolCategory';

/**
 * Cached metadata for a single tool, keyed by codebase + tool path (see
 * `id`) so the same tool name/path in different repositories never
 * collides. Stored in IndexedDB by services/cache/IndexedDbService.ts.
 */
export interface CacheEntry {
  /** Primary key: `${codebaseId}::${toolPath}`. */
  id: string;
  /** Identifier of the codebase (root) this entry belongs to. */
  codebaseId: string;
  /** Tool directory path relative to the codebase root. */
  toolPath: string;
  toolName: string;
  category: ToolCategory;

  skillMdPath: string | null;
  skillMdSize: number | null;
  skillMdLastModified: number | null;
  /** Cached so a cache hit never needs to reread skill.md from disk. */
  skillMdContent: string | null;

  readmePath: string | null;
  readmeSize: number | null;
  readmeLastModified: number | null;

  description: string;
  readme: string;
  readmeGenerated: boolean;
  readmeSource: import('./Tool').ReadmeSource;
  /** Version of application-provided documentation used for predefined tools. */
  metadataVersion: string | null;
  metadataWarnings: string[];

  /** Timestamp (ms) this entry was last written. */
  cachedAt: number;
}
