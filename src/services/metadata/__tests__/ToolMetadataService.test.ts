import { describe, expect, it } from 'vitest';
import { ToolCategory } from '../../../models/ToolCategory';
import { buildToolMetadata } from '../ToolMetadataService';
import { MAX_SKILL_MD_SIZE_BYTES } from '../limits';
import { createFakeDirectoryHandle, createFakeFileHandle } from './testUtils';

const baseIdentity = {
  id: 'codebase::tools/developer/skills/azure-devops',
  name: 'azure-devops',
  category: ToolCategory.Skills,
  path: 'tools/developer/skills/azure-devops',
};

describe('buildToolMetadata', () => {
  it('A: uses skill.md for description and the existing README as-is', async () => {
    const directoryHandle = createFakeDirectoryHandle('azure-devops', {
      'skill.md': createFakeFileHandle(
        'skill.md',
        '# Azure DevOps\n\n## Overview\n\nIntegrates with Azure DevOps for repository and pipeline operations.',
      ),
      'README.md': createFakeFileHandle('README.md', '# azure-devops\n\nExisting hand-written README.'),
    });

    const tool = await buildToolMetadata({ ...baseIdentity, directoryHandle });

    expect(tool.description).toContain('Integrates with Azure DevOps');
    expect(tool.readme).toBe('# azure-devops\n\nExisting hand-written README.');
    expect(tool.readmeGenerated).toBe(false);
    expect(tool.metadataWarnings).toHaveLength(0);
  });

  it('B: generates a README from skill.md when only skill.md exists', async () => {
    const directoryHandle = createFakeDirectoryHandle('bugPilot', {
      'skill.md': createFakeFileHandle('skill.md', '# BugPilot\n\n## Overview\n\nAutomates bug triage.'),
    });

    const tool = await buildToolMetadata({
      ...baseIdentity,
      name: 'bugPilot',
      path: 'tools/developer/skills/bugPilot',
      directoryHandle,
    });

    expect(tool.description).toContain('Automates bug triage');
    expect(tool.readmeGenerated).toBe(true);
    expect(tool.readme).toContain('# bugPilot');
    expect(tool.readme).toContain('Automates bug triage');
  });

  it('C: reports "No skill.md found." and still shows the existing README', async () => {
    const directoryHandle = createFakeDirectoryHandle('parse-logs', {
      'README.md': createFakeFileHandle('README.md', '# parse-logs\n\nHand-written usage docs.'),
    });

    const tool = await buildToolMetadata({
      ...baseIdentity,
      name: 'parse-logs',
      category: ToolCategory.Utilities,
      path: 'tools/developer/utilities/parse-logs',
      directoryHandle,
    });

    expect(tool.description).toBe('No skill.md found.');
    expect(tool.readme).toBe('# parse-logs\n\nHand-written usage docs.');
    expect(tool.readmeGenerated).toBe(false);
    expect(tool.metadataWarnings).toContain('skill.md not found');
  });

  it('D: still discovers the tool when neither file exists', async () => {
    const directoryHandle = createFakeDirectoryHandle('target-diagnostics', {});

    const tool = await buildToolMetadata({
      ...baseIdentity,
      name: 'target-diagnostics',
      category: ToolCategory.Utilities,
      path: 'tools/developer/utilities/target-diagnostics',
      directoryHandle,
    });

    expect(tool.description).toBe('No metadata available.');
    expect(tool.readme).toBe('No README.md or skill.md was found for this tool.');
    expect(tool.metadataWarnings).toContain('skill.md not found');
  });

  it('E: truncates an oversized skill.md instead of freezing or crashing', async () => {
    const hugeContent = `# Huge\n\n## Overview\n\n${'x'.repeat(MAX_SKILL_MD_SIZE_BYTES + 5000)}`;
    const directoryHandle = createFakeDirectoryHandle('huge-tool', {
      'skill.md': createFakeFileHandle('skill.md', hugeContent),
    });

    const tool = await buildToolMetadata({ ...baseIdentity, name: 'huge-tool', directoryHandle });

    expect(tool.skillMdContent?.length).toBeLessThanOrEqual(MAX_SKILL_MD_SIZE_BYTES);
    expect(tool.metadataWarnings.some((warning) => warning.includes('exceeds'))).toBe(true);
  });

  it('handles malformed Markdown without crashing', async () => {
    const directoryHandle = createFakeDirectoryHandle('weird-tool', {
      'skill.md': createFakeFileHandle('skill.md', '### \n#####BrokenHeading{{{ }}} <<<not markdown>>>'),
    });

    const tool = await buildToolMetadata({ ...baseIdentity, name: 'weird-tool', directoryHandle });

    expect(typeof tool.description).toBe('string');
    expect(tool.description.length).toBeGreaterThan(0);
  });
});
