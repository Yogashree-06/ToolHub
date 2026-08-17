import type { Tool } from '../../models/Tool';
import { ToolCategory } from '../../models/ToolCategory';
import type { ScanResult, ScanProgress, ScanError } from '../../models/ScanResult';
import { toErrorMessage } from '../../utils/errorUtils';
import { joinPath } from '../../utils/pathUtils';
import { walkDirectory } from './DirectoryWalker';
import { buildToolMetadata } from '../metadata/ToolMetadataService';
import { processTool } from './CachedToolProcessor';
import { resolveCodebaseId } from '../cache/CodebaseIdentityService';
import { deleteTool, getToolsForCodebase, isCacheAvailable } from '../cache/CacheService';
import { logCache } from '../../utils/cacheLogger';

const CACHE_UNAVAILABLE_WARNING = 'Local cache is unavailable. Scanning without cache.';

export interface ScanOptions {
  /** Polled periodically; when it returns true, the scan stops as soon as reasonably possible. */
  isCancelled?: () => boolean;
  /** Called as soon as a non-fatal warning is known, rather than waiting for the final ScanResult. */
  onWarning?: (message: string) => void;
}

/**
 * Scans a codebase root for Skills/BuildTools/Utilities tools.
 * Phase 2 discovers tool identity (name/category/path); Phase 3 adds
 * skill.md/README metadata via ToolMetadataService; Phase 4 adds an
 * IndexedDB-backed cache (via CachedToolProcessor) so unchanged tools are
 * never reread on subsequent scans; Phase 5 adds cooperative cancellation so
 * it can be run from (and stopped early inside) a Web Worker.
 */
export async function scanCodebase(
  root: FileSystemDirectoryHandle,
  onProgress?: (progress: ScanProgress) => void,
  options?: ScanOptions,
): Promise<ScanResult> {
  const startedAt = performance.now();
  const tools: Tool[] = [];
  const errors: ScanError[] = [];
  let directoriesScanned = 0;
  let ignoredDirectories = 0;
  let cacheHits = 0;
  let newTools = 0;
  let modifiedTools = 0;
  let toolsProcessed = 0;
  const isCancelled = options?.isCancelled ?? (() => false);

  const cacheAvailable = await isCacheAvailable();
  const cacheWarning = cacheAvailable ? null : CACHE_UNAVAILABLE_WARNING;
  if (cacheWarning) {
    options?.onWarning?.(cacheWarning);
  }
  // Falls back to a non-persistent, name-based id when the cache itself is unavailable;
  // a real, restart-durable id is only meaningful once IndexedDB can be used.
  const codebaseId = cacheAvailable ? await resolveCodebaseId(root) : `session::${root.name}`;

  function reportProgress(currentDirectory: string) {
    onProgress?.({
      directoriesScanned,
      toolsDiscovered: tools.length,
      currentDirectory,
      toolsProcessed,
      cacheHits,
    });
  }

  async function handleCategoryFound(
    category: ToolCategory,
    categoryHandle: FileSystemDirectoryHandle,
    categoryPath: string,
  ) {
    try {
      for await (const [childName, childEntry] of categoryHandle.entries()) {
        if (isCancelled()) {
          return;
        }
        if (childEntry.kind !== 'directory') {
          continue;
        }
        const toolPath = joinPath(categoryPath, childName);
        const toolHandle = childEntry as FileSystemDirectoryHandle;
        try {
          if (cacheAvailable) {
            const { tool, status } = await processTool({
              codebaseId,
              name: childName,
              category,
              path: toolPath,
              directoryHandle: toolHandle,
            });
            tools.push(tool);
            if (status === 'hit') {
              cacheHits += 1;
            } else {
              toolsProcessed += 1;
              if (status === 'new') {
                newTools += 1;
              } else {
                modifiedTools += 1;
              }
            }
          } else {
            const tool = await buildToolMetadata({
              id: `${codebaseId}::${toolPath}`,
              name: childName,
              category,
              path: toolPath,
              directoryHandle: toolHandle,
            });
            tools.push(tool);
            toolsProcessed += 1;
            newTools += 1;
          }
        } catch (error) {
          // Metadata gathering should never throw (it degrades to warnings), but guard anyway
          // so one problematic tool cannot abort discovery of the rest of the codebase.
          errors.push({ path: toolPath, message: toErrorMessage(error) });
        }
        reportProgress(toolPath);
      }
    } catch (error) {
      errors.push({ path: categoryPath, message: toErrorMessage(error) });
    }
  }

  await walkDirectory(root, '', {
    onDirectoryVisited: (path) => {
      directoriesScanned += 1;
      reportProgress(path);
    },
    onIgnored: () => {
      ignoredDirectories += 1;
    },
    onCategoryFound: handleCategoryFound,
    onError: (path, message) => {
      errors.push({ path, message });
    },
    isCancelled,
  });

  let deletedTools = 0;
  if (cacheAvailable && !isCancelled()) {
    try {
      const discoveredPaths = new Set(tools.map((tool) => tool.path));
      const cachedEntries = await getToolsForCodebase(codebaseId);
      for (const entry of cachedEntries) {
        if (!discoveredPaths.has(entry.toolPath)) {
          await deleteTool(codebaseId, entry.toolPath);
          logCache('DELETED', entry.toolPath);
          deletedTools += 1;
        }
      }
    } catch (error) {
      errors.push({ path: '', message: `Failed to reconcile deleted tools: ${toErrorMessage(error)}` });
    }
  }

  const skillsCount = tools.filter((tool) => tool.category === ToolCategory.Skills).length;
  const buildToolsCount = tools.filter((tool) => tool.category === ToolCategory.BuildTools).length;
  const utilitiesCount = tools.filter((tool) => tool.category === ToolCategory.Utilities).length;

  return {
    tools,
    totalTools: tools.length,
    skillsCount,
    buildToolsCount,
    utilitiesCount,
    cacheHits,
    cacheMisses: newTools + modifiedTools,
    newTools,
    modifiedTools,
    deletedTools,
    errors,
    duration: performance.now() - startedAt,
    directoriesScanned,
    ignoredDirectories,
    cacheWarning,
  };
}
