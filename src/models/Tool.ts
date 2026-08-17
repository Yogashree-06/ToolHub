import type { ToolCategory } from './ToolCategory';

export type CacheStatus = 'hit' | 'new' | 'modified' | 'unknown';
export type ReadmeSource = 'existing' | 'predefined' | 'generated' | 'none';

export interface Tool {
  /** Stable identity combining codebase + path, e.g. "<codebaseId>::tools/developer/skills/azure-devops". */
  id: string;
  name: string;
  category: ToolCategory;
  /** Path of the tool directory relative to the selected codebase root. */
  path: string;
  /** Path of skill.md relative to the codebase root, or null if it wasn't found. */
  skillMdPath: string | null;
  /** Raw skill.md text (possibly truncated for large files), or null if it wasn't found/readable. */
  skillMdContent: string | null;
  /** Short, generated description shown in the tool list/details. */
  description: string;
  /** README content shown in the details panel (existing or generated). */
  readme: string;
  /** Path of README.md relative to the codebase root, or null if it was generated/unavailable. */
  readmePath: string | null;
  /** True when `readme` was generated locally from skill.md rather than read from an existing README.md. */
  readmeGenerated: boolean;
  /** Identifies whether README content came from the tool, built-in docs, generation, or nowhere. */
  readmeSource: ReadmeSource;
  /** Non-fatal issues encountered while gathering this tool's metadata (e.g. "skill.md not found"). */
  metadataWarnings: string[];
  cacheStatus: CacheStatus;
}
