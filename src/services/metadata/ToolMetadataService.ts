import type { Tool } from '../../models/Tool';
import type { ToolCategory } from '../../models/ToolCategory';
import { toErrorMessage } from '../../utils/errorUtils';
import { joinPath } from '../../utils/pathUtils';
import { locateMetadataFiles } from './MetadataFileLocator';
import { parseSkillMd } from './SkillMdParser';
import { generateDescription } from './DescriptionGenerator';
import { generateReadme } from './ReadmeService';
import { MAX_README_SIZE_BYTES, MAX_SKILL_MD_SIZE_BYTES } from './limits';
import { getPredefinedBuildToolDocumentation } from '../../data/buildToolReadmes';

export interface ToolIdentity {
  id: string;
  name: string;
  category: ToolCategory;
  /** Tool directory path relative to the codebase root. */
  path: string;
  directoryHandle: FileSystemDirectoryHandle;
}

async function readFileWithLimit(
  handle: FileSystemFileHandle,
  maxBytes: number,
  warnings: string[],
  label: string,
): Promise<string> {
  const file = await handle.getFile();
  if (file.size > maxBytes) {
    warnings.push(`${label} exceeds ${maxBytes} bytes; only the first ${maxBytes} bytes were processed.`);
    return await file.slice(0, maxBytes).text();
  }
  return await file.text();
}

/**
 * Reads only skill.md/README.md (never other files in the tool directory)
 * and produces a fully populated Tool. Never throws: any failure degrades to
 * a warning and a placeholder value so scanning always continues.
 */
export async function buildToolMetadata(identity: ToolIdentity): Promise<Tool> {
  const warnings: string[] = [];
  let skillMdContent: string | null = null;
  let skillMdPath: string | null = null;
  let readmePath: string | null = null;
  let readmeExisted = false;
  let readmeContent = '';
  const predefinedDocumentation = getPredefinedBuildToolDocumentation(identity.category, identity.name);

  try {
    const { skillMd, readme } = await locateMetadataFiles(identity.directoryHandle);

    if (skillMd) {
      skillMdPath = joinPath(identity.path, skillMd.name);
      try {
        skillMdContent = await readFileWithLimit(skillMd.handle, MAX_SKILL_MD_SIZE_BYTES, warnings, 'skill.md');
      } catch (error) {
        warnings.push(`Failed to read skill.md: ${toErrorMessage(error)}`);
      }
    } else {
      warnings.push('skill.md not found');
    }

    if (readme) {
      readmeExisted = true;
      readmePath = joinPath(identity.path, readme.name);
      try {
        readmeContent = await readFileWithLimit(readme.handle, MAX_README_SIZE_BYTES, warnings, 'README.md');
      } catch (error) {
        warnings.push(`Failed to read README.md: ${toErrorMessage(error)}`);
        readmeExisted = false;
        readmePath = null;
      }
    }
  } catch (error) {
    warnings.push(`Failed to inspect tool directory: ${toErrorMessage(error)}`);
  }

  let description: string;
  if (predefinedDocumentation) {
    description = predefinedDocumentation.description;
  } else if (skillMdContent) {
    try {
      description = generateDescription(parseSkillMd(skillMdContent));
    } catch (error) {
      warnings.push(`Failed to parse skill.md: ${toErrorMessage(error)}`);
      description = 'No metadata available.';
    }
  } else if (readmeExisted) {
    description = 'No skill.md found.';
  } else {
    description = 'No metadata available.';
  }

  let readme: string;
  let readmeGenerated = false;
  let readmeSource: Tool['readmeSource'];
  if (readmeExisted) {
    readme = readmeContent;
    readmeSource = 'existing';
  } else if (predefinedDocumentation) {
    readme = predefinedDocumentation.readme;
    readmeSource = 'predefined';
  } else if (skillMdContent) {
    readme = generateReadme({
      toolName: identity.name,
      category: identity.category,
      description,
      skillMdContent,
    });
    readmeGenerated = true;
    readmeSource = 'generated';
  } else {
    readme = 'No README.md or skill.md was found for this tool.';
    readmeSource = 'none';
  }

  return {
    id: identity.id,
    name: identity.name,
    category: identity.category,
    path: identity.path,
    skillMdPath,
    skillMdContent,
    description,
    readme,
    readmePath,
    readmeGenerated,
    readmeSource,
    metadataWarnings: warnings,
    cacheStatus: 'unknown',
  };
}
