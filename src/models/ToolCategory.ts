export const ToolCategory = {
  Skills: 'Skills',
  BuildTools: 'BuildTools',
  Utilities: 'Utilities',
} as const;

export type ToolCategory = (typeof ToolCategory)[keyof typeof ToolCategory];

/** Directory names (case-insensitive) that map to each category during traversal. */
export const CATEGORY_DIRECTORY_NAMES: Record<ToolCategory, string> = {
  [ToolCategory.Skills]: 'skills',
  [ToolCategory.BuildTools]: 'build-tools',
  [ToolCategory.Utilities]: 'utilities',
};

/** Human-readable label for each category, shown in the UI. */
export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  [ToolCategory.Skills]: 'AI Skill',
  [ToolCategory.BuildTools]: 'Build Tool',
  [ToolCategory.Utilities]: 'Utility',
};
