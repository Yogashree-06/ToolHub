import type { ToolCategory } from '../../models/ToolCategory';
import type { Tool } from '../../models/Tool';
import type { CacheEntry } from '../../models/CacheEntry';
import { locateMetadataFiles } from '../metadata/MetadataFileLocator';
import { buildToolMetadata } from '../metadata/ToolMetadataService';
import { getTool, saveTool } from '../cache/CacheService';
import { logCache } from '../../utils/cacheLogger';
import { getPredefinedBuildToolDocumentation } from '../../data/buildToolReadmes';

export type ToolProcessingStatus = 'hit' | 'new' | 'modified';

export interface ProcessToolParams {
  codebaseId: string;
  name: string;
  category: ToolCategory;
  path: string;
  directoryHandle: FileSystemDirectoryHandle;
}

export interface ProcessToolResult {
  tool: Tool;
  status: ToolProcessingStatus;
}

function cacheEntryToTool(entry: CacheEntry): Tool {
  return {
    id: entry.id,
    name: entry.toolName,
    category: entry.category,
    path: entry.toolPath,
    skillMdPath: entry.skillMdPath,
    skillMdContent: entry.skillMdContent,
    description: entry.description,
    readme: entry.readme,
    readmePath: entry.readmePath,
    readmeGenerated: entry.readmeGenerated,
    readmeSource: entry.readmeSource,
    metadataWarnings: entry.metadataWarnings,
    cacheStatus: 'hit',
  };
}

function toolToCacheEntry(
  tool: Tool,
  codebaseId: string,
  skillMdFile: File | null,
  readmeFile: File | null,
  metadataVersion: string | null,
): CacheEntry {
  return {
    id: tool.id,
    codebaseId,
    toolPath: tool.path,
    toolName: tool.name,
    category: tool.category,
    skillMdPath: tool.skillMdPath,
    skillMdSize: skillMdFile?.size ?? null,
    skillMdLastModified: skillMdFile?.lastModified ?? null,
    skillMdContent: tool.skillMdContent,
    readmePath: tool.readmePath,
    readmeSize: readmeFile?.size ?? null,
    readmeLastModified: readmeFile?.lastModified ?? null,
    description: tool.description,
    readme: tool.readme,
    readmeGenerated: tool.readmeGenerated,
    readmeSource: tool.readmeSource,
    metadataVersion,
    metadataWarnings: tool.metadataWarnings,
    cachedAt: Date.now(),
  };
}

/** True when a file's presence/size/lastModified match what's cached (no content comparison). */
function fileUnchanged(file: File | null, cachedSize: number | null, cachedLastModified: number | null): boolean {
  if (file === null) {
    return cachedSize === null && cachedLastModified === null;
  }
  return file.size === cachedSize && file.lastModified === cachedLastModified;
}

/**
 * Resolves one discovered tool against the cache. Only file *metadata*
 * (size/lastModified) is checked to decide HIT vs NEW/MODIFIED - never file
 * content - so cache hits never reread skill.md/README.md. ToolMetadataService
 * (which does read content) is only invoked for new or modified tools.
 */
export async function processTool(params: ProcessToolParams): Promise<ProcessToolResult> {
  const { codebaseId, path, directoryHandle } = params;
  // The id is always derived from codebaseId+path (never trusted from the caller) so it can
  // never drift out of sync with the key used to look the entry up in the cache.
  const id = `${codebaseId}::${path}`;

  const located = await locateMetadataFiles(directoryHandle);
  const skillMdFile = located.skillMd ? await located.skillMd.handle.getFile() : null;
  const readmeFile = located.readme ? await located.readme.handle.getFile() : null;
  const predefinedDocumentation = getPredefinedBuildToolDocumentation(params.category, params.name);
  const metadataVersion = readmeFile ? null : predefinedDocumentation?.version ?? null;

  const cached = await getTool(codebaseId, path);

  if (
    cached &&
    cached.metadataVersion === metadataVersion &&
    fileUnchanged(skillMdFile, cached.skillMdSize, cached.skillMdLastModified) &&
    fileUnchanged(readmeFile, cached.readmeSize, cached.readmeLastModified)
  ) {
    logCache('HIT', path);
    return { tool: cacheEntryToTool(cached), status: 'hit' };
  }

  const tool = await buildToolMetadata({
    id,
    name: params.name,
    category: params.category,
    path,
    directoryHandle,
  });

  await saveTool(toolToCacheEntry(tool, codebaseId, skillMdFile, readmeFile, metadataVersion));

  if (cached) {
    logCache('MODIFIED', path);
    return { tool: { ...tool, cacheStatus: 'modified' }, status: 'modified' };
  }

  logCache('MISS', path);
  return { tool: { ...tool, cacheStatus: 'new' }, status: 'new' };
}
