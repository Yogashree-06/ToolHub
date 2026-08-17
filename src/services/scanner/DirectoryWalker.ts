import type { ToolCategory } from '../../models/ToolCategory';
import { isIgnoredDirectory } from '../../utils/ignoreRules';
import { joinPath } from '../../utils/pathUtils';
import { toErrorMessage } from '../../utils/errorUtils';
import { detectCategory } from './CategoryDetector';

export interface WalkCallbacks {
  /** Called once per non-ignored, non-category directory visited (including the root). */
  onDirectoryVisited?: (path: string) => void;
  /** Called once per ignored directory encountered (it is not traversed into). */
  onIgnored?: (path: string) => void;
  /** Called when a category directory (skills/build-tools/utilities) is found. Its children are not walked further. */
  onCategoryFound?: (
    category: ToolCategory,
    handle: FileSystemDirectoryHandle,
    path: string,
  ) => Promise<void> | void;
  /** Called when a directory could not be read (permission denied, deleted mid-scan, etc.). */
  onError?: (path: string, message: string) => void;
  /** Polled periodically; when it returns true, traversal stops as soon as reasonably possible. */
  isCancelled?: () => boolean;
}

/**
 * Recursively walks a directory tree using the File System Access API,
 * skipping ignored directories and stopping traversal as soon as a
 * category directory is found (its tools are enumerated by the caller,
 * not walked further by this function).
 */
export async function walkDirectory(
  handle: FileSystemDirectoryHandle,
  path: string,
  callbacks: WalkCallbacks,
): Promise<void> {
  let entries: AsyncIterableIterator<[string, FileSystemHandle]>;
  try {
    entries = handle.entries();
  } catch (error) {
    callbacks.onError?.(path, toErrorMessage(error));
    return;
  }

  while (true) {
    if (callbacks.isCancelled?.()) {
      return;
    }

    let step: IteratorResult<[string, FileSystemHandle]>;
    try {
      step = await entries.next();
    } catch (error) {
      callbacks.onError?.(path, toErrorMessage(error));
      return;
    }
    if (step.done) {
      return;
    }

    const [name, entry] = step.value;
    if (entry.kind !== 'directory') {
      continue;
    }

    if (isIgnoredDirectory(name)) {
      callbacks.onIgnored?.(joinPath(path, name));
      continue;
    }

    const childPath = joinPath(path, name);
    const childHandle = entry as FileSystemDirectoryHandle;
    const category = detectCategory(name);

    callbacks.onDirectoryVisited?.(childPath);

    if (category) {
      try {
        await callbacks.onCategoryFound?.(category, childHandle, childPath);
      } catch (error) {
        callbacks.onError?.(childPath, toErrorMessage(error));
      }
      continue;
    }

    try {
      await walkDirectory(childHandle, childPath, callbacks);
    } catch (error) {
      callbacks.onError?.(childPath, toErrorMessage(error));
    }
  }
}
