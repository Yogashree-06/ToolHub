import { beforeEach, describe, expect, it } from 'vitest';
import { DATABASE_NAME, resetDatabaseConnectionForTests } from '../../cache/IndexedDbService';
import { processTool } from '../CachedToolProcessor';
import { ToolCategory } from '../../../models/ToolCategory';
import { createFakeDirectoryHandle, createFakeFileHandle } from '../../metadata/__tests__/testUtils';

function deleteFakeDatabase(): Promise<void> {
  return new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}

const baseParams = {
  codebaseId: 'codebaseA',
  name: 'azure-devops',
  category: ToolCategory.Skills,
  path: 'skills/azure-devops',
};

describe('processTool (cache decision)', () => {
  beforeEach(async () => {
    resetDatabaseConnectionForTests();
    await deleteFakeDatabase();
  });

  it('reports NEW and reads content on first encounter', async () => {
    const directoryHandle = createFakeDirectoryHandle('azure-devops', {
      'skill.md': createFakeFileHandle('skill.md', '# Azure DevOps\n\n## Overview\n\nIntegrates with Azure DevOps.'),
    });

    const result = await processTool({ ...baseParams, directoryHandle });

    expect(result.status).toBe('new');
    expect(result.tool.description).toContain('Integrates with Azure DevOps');
  });

  it('reports HIT on the second scan when nothing changed', async () => {
    const skillMd = createFakeFileHandle('skill.md', '# Azure DevOps\n\n## Overview\n\nIntegrates with Azure DevOps.');
    const directoryHandle = createFakeDirectoryHandle('azure-devops', { 'skill.md': skillMd });

    await processTool({ ...baseParams, directoryHandle });
    const second = await processTool({ ...baseParams, directoryHandle });

    expect(second.status).toBe('hit');
    expect(second.tool.description).toContain('Integrates with Azure DevOps');
  });

  it('reports MODIFIED when skill.md size/lastModified changes', async () => {
    const directoryHandleV1 = createFakeDirectoryHandle('azure-devops', {
      'skill.md': createFakeFileHandle('skill.md', '## Overview\n\nOriginal description.', 1000),
    });
    await processTool({ ...baseParams, directoryHandle: directoryHandleV1 });

    const directoryHandleV2 = createFakeDirectoryHandle('azure-devops', {
      'skill.md': createFakeFileHandle('skill.md', '## Overview\n\nUpdated description after edit.', 2000),
    });
    const result = await processTool({ ...baseParams, directoryHandle: directoryHandleV2 });

    expect(result.status).toBe('modified');
    expect(result.tool.description).toContain('Updated description');
  });

  it('reports MODIFIED when only README.md changes and reuses the same description', async () => {
    const skillMd = createFakeFileHandle('skill.md', '## Overview\n\nStable description.');
    const directoryHandleV1 = createFakeDirectoryHandle('azure-devops', {
      'skill.md': skillMd,
      'README.md': createFakeFileHandle('README.md', 'Original README.', 1000),
    });
    const first = await processTool({ ...baseParams, directoryHandle: directoryHandleV1 });
    expect(first.tool.readme).toBe('Original README.');

    const directoryHandleV2 = createFakeDirectoryHandle('azure-devops', {
      'skill.md': skillMd,
      'README.md': createFakeFileHandle('README.md', 'Updated README contents.', 2000),
    });
    const second = await processTool({ ...baseParams, directoryHandle: directoryHandleV2 });

    expect(second.status).toBe('modified');
    expect(second.tool.readme).toBe('Updated README contents.');
    expect(second.tool.description).toContain('Stable description');
  });

  it('does not reread file content on a cache hit (skill.md content still available from cache)', async () => {
    const directoryHandle = createFakeDirectoryHandle('bugPilot', {
      'skill.md': createFakeFileHandle('skill.md', '## Overview\n\nAutomates bug triage.'),
    });

    await processTool({ ...baseParams, name: 'bugPilot', path: 'skills/bugPilot', directoryHandle });
    const result = await processTool({ ...baseParams, name: 'bugPilot', path: 'skills/bugPilot', directoryHandle });

    expect(result.status).toBe('hit');
    expect(result.tool.skillMdContent).toContain('Automates bug triage');
    expect(result.tool.readmeGenerated).toBe(true);
  });

  it('caches a known Build Tool even when it has no metadata files', async () => {
    const directoryHandle = createFakeDirectoryHandle('AutomatedBuildSequence', {});
    const result = await processTool({
      ...baseParams,
      name: 'AutomatedBuildSequence',
      category: ToolCategory.BuildTools,
      path: 'build-tools/AutomatedBuildSequence',
      directoryHandle,
    });
    const second = await processTool({
      ...baseParams,
      name: 'Automated Build Sequence',
      category: ToolCategory.BuildTools,
      path: 'build-tools/AutomatedBuildSequence',
      directoryHandle,
    });

    expect(result.status).toBe('new');
    expect(result.tool.readmeSource).toBe('predefined');
    expect(second.status).toBe('hit');
    expect(second.tool.readmeSource).toBe('predefined');
  });
});
