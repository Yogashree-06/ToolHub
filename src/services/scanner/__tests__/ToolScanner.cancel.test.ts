import { beforeEach, describe, expect, it } from 'vitest';
import { DATABASE_NAME, resetDatabaseConnectionForTests } from '../../cache/IndexedDbService';
import { resetCodebaseIdentityForTests } from '../../cache/CodebaseIdentityService';
import { scanCodebase } from '../ToolScanner';
import { createFakeDirectoryHandle, createFakeFileHandle } from '../../metadata/__tests__/testUtils';

function deleteFakeDatabase(): Promise<void> {
  return new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}

function buildRootWithManySkills(count: number): FileSystemDirectoryHandle {
  const skills: Record<string, FileSystemHandle> = {};
  for (let i = 0; i < count; i += 1) {
    skills[`skill${i}`] = createFakeDirectoryHandle(`skill${i}`, {
      'skill.md': createFakeFileHandle('skill.md', `## Overview\n\nSkill number ${i}.`),
    });
  }
  return createFakeDirectoryHandle('root', {
    skills: createFakeDirectoryHandle('skills', skills),
  });
}

describe('scanCodebase cancellation and warnings', () => {
  beforeEach(async () => {
    resetDatabaseConnectionForTests();
    resetCodebaseIdentityForTests();
    await deleteFakeDatabase();
  });

  it('stops discovering tools once isCancelled() returns true', async () => {
    const root = buildRootWithManySkills(50);
    let cancelled = false;

    const result = await scanCodebase(root, (progress) => {
      // Cancel partway through so we can assert the scan didn't process every tool.
      if (progress.toolsDiscovered >= 5) {
        cancelled = true;
      }
    }, {
      isCancelled: () => cancelled,
    });

    expect(result.totalTools).toBeLessThan(50);
  });

  it('invokes onWarning as soon as the cache is known to be unavailable', async () => {
    resetDatabaseConnectionForTests();
    // Simulate an unavailable IndexedDB by pointing at a global without indexedDB support.
    const originalIndexedDb = globalThis.indexedDB;
    // @ts-expect-error -- deliberately removing indexedDB to simulate an unsupported browser.
    delete globalThis.indexedDB;

    try {
      const root = createFakeDirectoryHandle('root', {});
      const warnings: string[] = [];

      const result = await scanCodebase(root, undefined, {
        onWarning: (message) => warnings.push(message),
      });

      expect(warnings).toEqual(['Local cache is unavailable. Scanning without cache.']);
      expect(result.cacheWarning).toBe('Local cache is unavailable. Scanning without cache.');
    } finally {
      globalThis.indexedDB = originalIndexedDb;
    }
  });
});
