export interface FoundFile {
  handle: FileSystemFileHandle;
  name: string;
}

export interface MetadataFiles {
  skillMd: FoundFile | null;
  readme: FoundFile | null;
}

/**
 * Scans only the immediate children of a tool directory (never recursing)
 * to locate skill.md and README.md, matching case-insensitively.
 */
export async function locateMetadataFiles(directory: FileSystemDirectoryHandle): Promise<MetadataFiles> {
  let skillMd: FoundFile | null = null;
  let readme: FoundFile | null = null;

  for await (const [name, entry] of directory.entries()) {
    if (entry.kind !== 'file') {
      continue;
    }
    const lowerName = name.toLowerCase();
    if (lowerName === 'skill.md' && !skillMd) {
      skillMd = { handle: entry as FileSystemFileHandle, name };
    } else if (lowerName === 'readme.md' && !readme) {
      readme = { handle: entry as FileSystemFileHandle, name };
    }
  }

  return { skillMd, readme };
}
