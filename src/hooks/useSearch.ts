import { useMemo } from 'react';
import type { Tool } from '../models/Tool';
import { CATEGORY_LABELS, ToolCategory } from '../models/ToolCategory';

export type ToolCategoryFilter = 'All' | ToolCategory;

function normalize(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/[-_]+/g, ' ')
    .replaceAll('/', ' ')
    .replace(/\s+/g, ' ');
}

function compareTools(left: Tool, right: Tool): number {
  return left.name.localeCompare(right.name, undefined, { sensitivity: 'base' });
}

export interface FilteredTools {
  all: Tool[];
  [ToolCategory.Skills]: Tool[];
  [ToolCategory.BuildTools]: Tool[];
  [ToolCategory.Utilities]: Tool[];
}

export function filterAndSortTools(
  tools: Tool[],
  query: string,
  category: ToolCategoryFilter,
): FilteredTools {
  const normalizedQuery = normalize(query);
  const matches = tools.filter((tool) => {
    if (category !== 'All' && tool.category !== category) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const searchable = normalize(
      [tool.name, tool.description, CATEGORY_LABELS[tool.category], tool.category, tool.path].join(' '),
    );
    return searchable.includes(normalizedQuery);
  });

  const sorted = [...matches].sort(compareTools);
  return {
    all: sorted,
    [ToolCategory.Skills]: sorted.filter((tool) => tool.category === ToolCategory.Skills),
    [ToolCategory.BuildTools]: sorted.filter((tool) => tool.category === ToolCategory.BuildTools),
    [ToolCategory.Utilities]: sorted.filter((tool) => tool.category === ToolCategory.Utilities),
  };
}

export function useSearch(tools: Tool[], query: string, category: ToolCategoryFilter): FilteredTools {
  return useMemo(() => filterAndSortTools(tools, query, category), [tools, query, category]);
}
