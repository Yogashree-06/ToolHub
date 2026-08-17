import { describe, expect, it } from 'vitest';
import { ToolCategory } from '../../../models/ToolCategory';
import { buildToolMetadata } from '../ToolMetadataService';
import { createFakeDirectoryHandle, createFakeFileHandle } from './testUtils';

const identity = {
  id: 'repo::BuildTools/AutomatedBuildSequence',
  name: 'AutomatedBuildSequence',
  category: ToolCategory.BuildTools,
  path: 'BuildTools/AutomatedBuildSequence',
};

describe('predefined Build Tool metadata', () => {
  it('uses built-in documentation without skill.md or README.md', async () => {
    const tool = await buildToolMetadata({
      ...identity,
      directoryHandle: createFakeDirectoryHandle('AutomatedBuildSequence', {}),
    });

    expect(tool.description).toContain('Build, Cabs, and Install');
    expect(tool.readmeSource).toBe('predefined');
    expect(tool.readmeGenerated).toBe(false);
    expect(tool.readme).toContain('# Automated Build Sequence');
  });

  it('matches known Build Tool name variants', async () => {
    const tool = await buildToolMetadata({
      ...identity,
      name: 'automated-build-sequence',
      directoryHandle: createFakeDirectoryHandle('automated-build-sequence', {}),
    });

    expect(tool.readmeSource).toBe('predefined');
  });

  it('gives an actual README priority over predefined documentation', async () => {
    const tool = await buildToolMetadata({
      ...identity,
      name: 'FATM_desktop_app',
      path: 'BuildTools/FATM_desktop_app',
      directoryHandle: createFakeDirectoryHandle('FATM_desktop_app', {
        'README.md': createFakeFileHandle('README.md', '# Local FATM documentation'),
      }),
    });

    expect(tool.readme).toBe('# Local FATM documentation');
    expect(tool.readmeSource).toBe('existing');
  });

  it('keeps unknown Build Tools available without metadata', async () => {
    const tool = await buildToolMetadata({
      ...identity,
      name: 'OtherBuildTool',
      directoryHandle: createFakeDirectoryHandle('OtherBuildTool', {}),
    });

    expect(tool.readmeSource).toBe('none');
    expect(tool.description).toBe('No metadata available.');
  });
});
