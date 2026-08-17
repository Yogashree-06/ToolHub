import { describe, expect, it } from 'vitest';
import { ToolCategory } from '../models/ToolCategory';
import type { Tool } from '../models/Tool';
import { filterAndSortTools } from './useSearch';

function tool(overrides: Partial<Tool>): Tool {
  return {
    id: overrides.id ?? overrides.name ?? 'tool',
    name: overrides.name ?? 'tool',
    category: overrides.category ?? ToolCategory.Skills,
    path: overrides.path ?? 'skills/tool',
    skillMdPath: null,
    skillMdContent: null,
    description: overrides.description ?? '',
    readme: '',
    readmePath: null,
    readmeGenerated: false,
    readmeSource: 'none',
    metadataWarnings: [],
    cacheStatus: 'unknown',
  };
}

const tools = [
  tool({ name: 'bugPilot', category: ToolCategory.Skills, description: 'Automates bug triage', path: 'team/skills/bugPilot' }),
  tool({ name: 'azure-devops', category: ToolCategory.Skills, description: 'Repository pipelines', path: 'team/skills/azure-devops' }),
  tool({ name: 'target-diagnostics', category: ToolCategory.Utilities, description: 'Build target diagnostics', path: 'team/utilities/target-diagnostics' }),
  tool({ name: 'docx-authoring', category: ToolCategory.BuildTools, description: 'Creates documents', path: 'team/build-tools/docx-authoring' }),
];

describe('filterAndSortTools', () => {
  it('searches name, description, category, and relative path case-insensitively', () => {
    expect(filterAndSortTools(tools, 'AZURE', 'All').all.map((item) => item.name)).toEqual(['azure-devops']);
    expect(filterAndSortTools(tools, 'triage', 'All').all.map((item) => item.name)).toEqual(['bugPilot']);
    expect(filterAndSortTools(tools, 'build tool', 'All').all.map((item) => item.name)).toEqual(['docx-authoring']);
    expect(filterAndSortTools(tools, 'team utilities', 'All').all.map((item) => item.name)).toEqual(['target-diagnostics']);
  });

  it('is tolerant of whitespace and separators', () => {
    expect(filterAndSortTools(tools, '  azure   devops ', 'All').all.map((item) => item.name)).toEqual(['azure-devops']);
  });

  it('filters by category and combines category with search', () => {
    expect(filterAndSortTools(tools, '', ToolCategory.Skills).all.map((item) => item.name)).toEqual(['azure-devops', 'bugPilot']);
    expect(filterAndSortTools(tools, 'azure', ToolCategory.Utilities).all).toHaveLength(0);
    expect(filterAndSortTools(tools, 'build', ToolCategory.BuildTools).all.map((item) => item.name)).toEqual(['docx-authoring']);
  });

  it('sorts each result alphabetically without changing the source array', () => {
    const result = filterAndSortTools(tools, '', 'All');
    expect(result.all.map((item) => item.name)).toEqual(['azure-devops', 'bugPilot', 'docx-authoring', 'target-diagnostics']);
    expect(tools.map((item) => item.name)).toEqual(['bugPilot', 'azure-devops', 'target-diagnostics', 'docx-authoring']);
  });

  it('returns empty results without affecting the underlying data', () => {
    expect(filterAndSortTools(tools, 'does-not-exist', 'All').all).toEqual([]);
    expect(tools).toHaveLength(4);
  });
});
