import { CATEGORY_LABELS, type ToolCategory } from '../../models/ToolCategory';

export interface GenerateReadmeInput {
  toolName: string;
  category: ToolCategory;
  description: string;
  skillMdContent: string | null;
}

const MAX_DETAILS_LENGTH = 1000;

function stripMarkdownForDetails(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/\s+\n/g, '\n')
    .trim();
}

/**
 * Builds a readable Markdown README locally from available metadata when no
 * README.md exists. Never calls an external API.
 */
export function generateReadme({ toolName, category, description, skillMdContent }: GenerateReadmeInput): string {
  const categoryLabel = CATEGORY_LABELS[category];
  const details = skillMdContent
    ? stripMarkdownForDetails(skillMdContent).slice(0, MAX_DETAILS_LENGTH)
    : 'No additional details available.';

  return [
    `# ${toolName}`,
    '',
    '## Overview',
    '',
    description,
    '',
    '## Category',
    '',
    categoryLabel,
    '',
    '## Details',
    '',
    details,
    '',
  ].join('\n');
}
