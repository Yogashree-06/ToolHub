import { describe, expect, it } from 'vitest';
import { locateMetadataFiles } from '../MetadataFileLocator';
import { createFakeDirectoryHandle, createFakeFileHandle } from './testUtils';

describe('locateMetadataFiles', () => {
  it('finds skill.md and README.md case-insensitively', async () => {
    const dir = createFakeDirectoryHandle('azure-devops', {
      'Skill.md': createFakeFileHandle('Skill.md', '# Azure DevOps'),
      'ReadMe.md': createFakeFileHandle('ReadMe.md', '# Azure DevOps README'),
      'config.json': createFakeFileHandle('config.json', '{}'),
    });

    const result = await locateMetadataFiles(dir);
    expect(result.skillMd?.name).toBe('Skill.md');
    expect(result.readme?.name).toBe('ReadMe.md');
  });

  it('returns nulls when neither file exists', async () => {
    const dir = createFakeDirectoryHandle('empty-tool', {
      'notes.txt': createFakeFileHandle('notes.txt', 'irrelevant'),
    });

    const result = await locateMetadataFiles(dir);
    expect(result.skillMd).toBeNull();
    expect(result.readme).toBeNull();
  });

  it('ignores directories with matching names (only files count)', async () => {
    const nestedDir = createFakeDirectoryHandle('skill.md', {});
    const dir = createFakeDirectoryHandle('tool', {
      'skill.md': nestedDir,
    });

    const result = await locateMetadataFiles(dir);
    expect(result.skillMd).toBeNull();
  });
});
