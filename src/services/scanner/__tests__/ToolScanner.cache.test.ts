import { beforeEach, describe, expect, it } from 'vitest';
import { DATABASE_NAME, resetDatabaseConnectionForTests } from '../../cache/IndexedDbService';
import { resetCodebaseIdentityForTests } from '../../cache/CodebaseIdentityService';
import { scanCodebase } from '../ToolScanner';
import { createFakeDirectoryHandle, createFakeFileHandle, createTaggedDirectoryHandle } from '../../metadata/__tests__/testUtils';

function deleteFakeDatabase(): Promise<void> {
  return new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}

/**
 * Builds a 7-tool fake codebase tree (3 skills, 2 build-tools, 2 utilities)
 * matching TestCodebase's cache-test fixture. `rootTag` simulates "the same
 * physical folder" across repeated (re)selections via isSameEntry().
 */
function buildRoot(
  rootTag: string,
  options: {
    skillAContent?: string;
    skillALastModified?: number;
    skillBReadmeContent?: string;
    skillBReadmeLastModified?: number;
    includeSkillC?: boolean;
    includeNewSkill?: boolean;
  } = {},
): FileSystemDirectoryHandle {
  const {
    skillAContent = '## Overview\n\nSkill A description.',
    skillALastModified = 1000,
    skillBReadmeContent = 'Skill B README.',
    skillBReadmeLastModified = 1000,
    includeSkillC = true,
    includeNewSkill = false,
  } = options;

  const skills: Record<string, FileSystemHandle> = {
    skillA: createFakeDirectoryHandle('skillA', {
      'skill.md': createFakeFileHandle('skill.md', skillAContent, skillALastModified),
    }),
    skillB: createFakeDirectoryHandle('skillB', {
      'skill.md': createFakeFileHandle('skill.md', '## Overview\n\nSkill B description.', 1000),
      'README.md': createFakeFileHandle('README.md', skillBReadmeContent, skillBReadmeLastModified),
    }),
  };
  if (includeSkillC) {
    skills.skillC = createFakeDirectoryHandle('skillC', {
      'skill.md': createFakeFileHandle('skill.md', '## Overview\n\nSkill C description.', 1000),
    });
  }
  if (includeNewSkill) {
    skills.newSkill = createFakeDirectoryHandle('newSkill', {
      'skill.md': createFakeFileHandle('skill.md', '## Overview\n\nBrand new skill.', 1000),
    });
  }

  const buildTools: Record<string, FileSystemHandle> = {
    toolA: createFakeDirectoryHandle('toolA', {
      'skill.md': createFakeFileHandle('skill.md', '## Overview\n\nTool A.', 1000),
    }),
    toolB: createFakeDirectoryHandle('toolB', {
      'skill.md': createFakeFileHandle('skill.md', '## Overview\n\nTool B.', 1000),
    }),
  };

  const utilities: Record<string, FileSystemHandle> = {
    utilityA: createFakeDirectoryHandle('utilityA', {
      'skill.md': createFakeFileHandle('skill.md', '## Overview\n\nUtility A.', 1000),
    }),
    utilityB: createFakeDirectoryHandle('utilityB', {
      'skill.md': createFakeFileHandle('skill.md', '## Overview\n\nUtility B.', 1000),
    }),
  };

  const developer = createFakeDirectoryHandle('developer', {
    skills: createFakeDirectoryHandle('skills', skills),
    'build-tools': createFakeDirectoryHandle('build-tools', buildTools),
    utilities: createFakeDirectoryHandle('utilities', utilities),
  });

  const tools = createFakeDirectoryHandle('tools', { developer });
  return createTaggedDirectoryHandle(rootTag, { tools });
}

describe('scanCodebase caching (integration)', () => {
  beforeEach(async () => {
    resetDatabaseConnectionForTests();
    resetCodebaseIdentityForTests();
    await deleteFakeDatabase();
  });

  it('TEST 1: first scan processes every tool as new', async () => {
    const result = await scanCodebase(buildRoot('RootA'));

    expect(result.totalTools).toBe(7);
    expect(result.newTools).toBe(7);
    expect(result.cacheHits).toBe(0);
    expect(result.modifiedTools).toBe(0);
    expect(result.deletedTools).toBe(0);
  });

  it('TEST 2: an identical second scan is all cache hits', async () => {
    await scanCodebase(buildRoot('RootA'));
    const second = await scanCodebase(buildRoot('RootA'));

    expect(second.totalTools).toBe(7);
    expect(second.cacheHits).toBe(7);
    expect(second.newTools).toBe(0);
    expect(second.modifiedTools).toBe(0);
    expect(second.deletedTools).toBe(0);
  });

  it('TEST 3: modifying one skill.md reprocesses only that tool', async () => {
    await scanCodebase(buildRoot('RootA'));
    const second = await scanCodebase(
      buildRoot('RootA', { skillAContent: '## Overview\n\nSkill A description, now updated.', skillALastModified: 2000 }),
    );

    expect(second.cacheHits).toBe(6);
    expect(second.modifiedTools).toBe(1);
    expect(second.newTools).toBe(0);
    expect(second.deletedTools).toBe(0);

    const skillA = second.tools.find((tool) => tool.path === 'tools/developer/skills/skillA');
    expect(skillA?.description).toContain('now updated');
  });

  it('TEST 4: modifying one README.md reprocesses only that tool', async () => {
    await scanCodebase(buildRoot('RootA'));
    const second = await scanCodebase(
      buildRoot('RootA', { skillBReadmeContent: 'Skill B README, now updated.', skillBReadmeLastModified: 2000 }),
    );

    expect(second.cacheHits).toBe(6);
    expect(second.modifiedTools).toBe(1);

    const skillB = second.tools.find((tool) => tool.path === 'tools/developer/skills/skillB');
    expect(skillB?.readme).toBe('Skill B README, now updated.');
  });

  it('TEST 5: adding a new tool only processes the new tool', async () => {
    await scanCodebase(buildRoot('RootA'));
    const second = await scanCodebase(buildRoot('RootA', { includeNewSkill: true }));

    expect(second.totalTools).toBe(8);
    expect(second.newTools).toBe(1);
    expect(second.cacheHits).toBe(7);
    expect(second.modifiedTools).toBe(0);
  });

  it('TEST 6: deleting a tool removes it from results and reports it as deleted', async () => {
    await scanCodebase(buildRoot('RootA'));
    const second = await scanCodebase(buildRoot('RootA', { includeSkillC: false }));

    expect(second.totalTools).toBe(6);
    expect(second.deletedTools).toBe(1);
    expect(second.tools.some((tool) => tool.path === 'tools/developer/skills/skillC')).toBe(false);
  });

  it('TEST 7: caches for two different codebases never mix', async () => {
    const resultA1 = await scanCodebase(buildRoot('RootA'));
    const resultB1 = await scanCodebase(buildRoot('RootB'));
    const resultA2 = await scanCodebase(buildRoot('RootA'));

    expect(resultA1.newTools).toBe(7);
    expect(resultB1.newTools).toBe(7);
    // Returning to A must hit A's own cache, unaffected by scanning B in between.
    expect(resultA2.cacheHits).toBe(7);
    expect(resultA2.newTools).toBe(0);
  });
});
