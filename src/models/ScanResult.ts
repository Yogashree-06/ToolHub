import type { Tool } from './Tool';

export interface ScanError {
  path: string;
  message: string;
}

export interface ScanResult {
  tools: Tool[];
  totalTools: number;
  skillsCount: number;
  buildToolsCount: number;
  utilitiesCount: number;
  cacheHits: number;
  cacheMisses: number;
  newTools: number;
  modifiedTools: number;
  deletedTools: number;
  errors: ScanError[];
  /** Scan duration in milliseconds. */
  duration: number;
  /** Non-ignored, non-category directories visited during traversal. */
  directoriesScanned: number;
  /** Directories skipped entirely because they matched the ignore rules. */
  ignoredDirectories: number;
  /** Set when IndexedDB was unavailable, e.g. "Local cache is unavailable. Scanning without cache." */
  cacheWarning: string | null;
}

/** Live progress snapshot emitted while a scan is in flight. */
export interface ScanProgress {
  directoriesScanned: number;
  toolsDiscovered: number;
  currentDirectory: string;
  /** Tools that required reading skill.md/README.md (new or modified). */
  toolsProcessed: number;
  cacheHits: number;
}
