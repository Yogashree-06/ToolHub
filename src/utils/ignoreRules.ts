/**
 * Directory names that must never be traversed, regardless of depth.
 * Matching is case-insensitive.
 */
export const IGNORED_DIRECTORY_NAMES: ReadonlySet<string> = new Set(
  [
    '.git',
    '.svn',
    '.hg',
    'node_modules',
    'bin',
    'obj',
    '.vs',
    'packages',
    'target',
    'build',
    'dist',
    'out',
    'coverage',
  ].map((name) => name.toLowerCase()),
);

export function isIgnoredDirectory(name: string): boolean {
  return IGNORED_DIRECTORY_NAMES.has(name.toLowerCase());
}
