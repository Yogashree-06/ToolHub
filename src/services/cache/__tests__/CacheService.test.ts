import { beforeEach, describe, expect, it } from 'vitest';
import { ToolCategory } from '../../../models/ToolCategory';
import type { CacheEntry } from '../../../models/CacheEntry';
import { DATABASE_NAME, resetDatabaseConnectionForTests } from '../IndexedDbService';
import { deleteTool, getTool, getToolsForCodebase, isCacheAvailable, saveTool } from '../CacheService';

function deleteFakeDatabase(): Promise<void> {
  return new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}

function makeEntry(overrides: Partial<CacheEntry> = {}): CacheEntry {
  return {
    id: 'codebaseA::skills/azure-devops',
    codebaseId: 'codebaseA',
    toolPath: 'skills/azure-devops',
    toolName: 'azure-devops',
    category: ToolCategory.Skills,
    skillMdPath: 'skills/azure-devops/skill.md',
    skillMdSize: 100,
    skillMdLastModified: 123,
    skillMdContent: '# Azure DevOps',
    readmePath: null,
    readmeSize: null,
    readmeLastModified: null,
    description: 'Integrates with Azure DevOps.',
    readme: 'Generated readme.',
    readmeGenerated: true,
    readmeSource: 'generated',
    metadataVersion: null,
    metadataWarnings: [],
    cachedAt: Date.now(),
    ...overrides,
  };
}

describe('CacheService', () => {
  beforeEach(async () => {
    resetDatabaseConnectionForTests();
    await deleteFakeDatabase();
  });

  it('reports the cache as available when IndexedDB works', async () => {
    expect(await isCacheAvailable()).toBe(true);
  });

  it('returns null for a tool that was never cached', async () => {
    expect(await getTool('codebaseA', 'skills/missing')).toBeNull();
  });

  it('saves and retrieves a tool by codebaseId + toolPath', async () => {
    const entry = makeEntry();
    await saveTool(entry);
    const fetched = await getTool('codebaseA', 'skills/azure-devops');
    expect(fetched).toEqual(entry);
  });

  it('keeps entries for the same tool path in different codebases separate', async () => {
    await saveTool(makeEntry({ id: 'codebaseA::skills/bugPilot', codebaseId: 'codebaseA', toolPath: 'skills/bugPilot' }));
    await saveTool(
      makeEntry({
        id: 'codebaseB::skills/bugPilot',
        codebaseId: 'codebaseB',
        toolPath: 'skills/bugPilot',
        description: 'Different repository entirely.',
      }),
    );

    const fromA = await getTool('codebaseA', 'skills/bugPilot');
    const fromB = await getTool('codebaseB', 'skills/bugPilot');
    expect(fromA?.description).not.toBe(fromB?.description);
  });

  it('deletes a cached tool', async () => {
    const entry = makeEntry();
    await saveTool(entry);
    await deleteTool(entry.codebaseId, entry.toolPath);
    expect(await getTool(entry.codebaseId, entry.toolPath)).toBeNull();
  });

  it('lists all cached tools for a codebase via the codebaseId index', async () => {
    await saveTool(makeEntry({ id: 'codebaseA::skills/a', toolPath: 'skills/a' }));
    await saveTool(makeEntry({ id: 'codebaseA::skills/b', toolPath: 'skills/b' }));
    await saveTool(makeEntry({ id: 'codebaseB::skills/c', codebaseId: 'codebaseB', toolPath: 'skills/c' }));

    const toolsForA = await getToolsForCodebase('codebaseA');
    expect(toolsForA).toHaveLength(2);
    expect(toolsForA.every((entry) => entry.codebaseId === 'codebaseA')).toBe(true);
  });

  it('ignores a corrupted cache entry instead of throwing', async () => {
    const entry = makeEntry();
    await saveTool(entry);
    // Overwrite with a malformed record missing required fields.
    await saveTool({ id: entry.id } as unknown as CacheEntry);
    expect(await getTool(entry.codebaseId, entry.toolPath)).toBeNull();
  });
});
