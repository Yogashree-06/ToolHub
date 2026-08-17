import { CATEGORY_DIRECTORY_NAMES, ToolCategory } from '../../models/ToolCategory';

const NAME_TO_CATEGORY = new Map<string, ToolCategory>(
  (Object.entries(CATEGORY_DIRECTORY_NAMES) as [ToolCategory, string][]).map(
    ([category, dirName]) => [dirName.toLowerCase(), category],
  ),
);

/** Returns the matching ToolCategory for a directory name, or null if it isn't a category directory. */
export function detectCategory(directoryName: string): ToolCategory | null {
  return NAME_TO_CATEGORY.get(directoryName.toLowerCase()) ?? null;
}
