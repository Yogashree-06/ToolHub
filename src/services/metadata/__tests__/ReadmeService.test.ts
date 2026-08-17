import { describe, expect, it } from 'vitest';
import { ToolCategory } from '../../../models/ToolCategory';
import { generateReadme } from '../ReadmeService';

describe('generateReadme', () => {
  it('produces readable Markdown including name, category and description', () => {
    const readme = generateReadme({
      toolName: 'azure-devops',
      category: ToolCategory.Skills,
      description: 'Integrates with Azure DevOps.',
      skillMdContent: '# Azure DevOps\n\n## Overview\n\nIntegrates with Azure DevOps.',
    });

    expect(readme).toContain('# azure-devops');
    expect(readme).toContain('## Overview');
    expect(readme).toContain('Integrates with Azure DevOps.');
    expect(readme).toContain('## Category');
    expect(readme).toContain('AI Skill');
    expect(readme).toContain('## Details');
  });

  it('handles a missing skill.md gracefully', () => {
    const readme = generateReadme({
      toolName: 'bugPilot',
      category: ToolCategory.Skills,
      description: 'No metadata available.',
      skillMdContent: null,
    });

    expect(readme).toContain('No additional details available.');
  });
});
