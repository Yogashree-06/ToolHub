/** Minimal in-memory fakes of the File System Access API for unit tests. */

// Fixed by default (rather than Date.now()) so rebuilding an "unchanged" fake tree across
// two simulated scans produces identical File fingerprints unless a test overrides it.
const DEFAULT_LAST_MODIFIED = 1_700_000_000_000;

export function createFakeFileHandle(
  name: string,
  content: string,
  lastModified: number = DEFAULT_LAST_MODIFIED,
): FileSystemFileHandle {
  const file = new File([content], name, { type: 'text/markdown', lastModified });
  return {
    kind: 'file',
    name,
    getFile: async () => file,
    isSameEntry: async () => false,
    queryPermission: async () => 'granted',
    requestPermission: async () => 'granted',
  } as unknown as FileSystemFileHandle;
}

export function createFakeDirectoryHandle(
  name: string,
  children: Record<string, FileSystemHandle>,
): FileSystemDirectoryHandle {
  const entryList: [string, FileSystemHandle][] = Object.entries(children);

  const handle: Record<string, unknown> = {
    kind: 'directory',
    name,
    isSameEntry: async () => false,
    queryPermission: async () => 'granted',
    requestPermission: async () => 'granted',
    getDirectoryHandle: async () => {
      throw new Error('not implemented in fake');
    },
    getFileHandle: async () => {
      throw new Error('not implemented in fake');
    },
    removeEntry: async () => {
      throw new Error('not implemented in fake');
    },
    entries: () => asyncIteratorFrom(entryList),
    keys: () => asyncIteratorFrom(entryList.map(([key]) => key)),
    values: () => asyncIteratorFrom(entryList.map(([, value]) => value)),
    [Symbol.asyncIterator]: () => asyncIteratorFrom(entryList),
  };

  return handle as unknown as FileSystemDirectoryHandle;
}

/**
 * Like createFakeDirectoryHandle, but `isSameEntry()` compares a shared tag instead of always
 * returning false - used to simulate "the user reselected the same physical folder" across
 * separately-constructed fake handles (e.g. two `scanCodebase()` calls in a test).
 */
export function createTaggedDirectoryHandle(
  tag: string,
  children: Record<string, FileSystemHandle> = {},
): FileSystemDirectoryHandle {
  const handle = createFakeDirectoryHandle(tag, children) as unknown as Record<string, unknown>;
  handle.isSameEntry = async (other: unknown) => (other as { __tag?: string } | null)?.__tag === tag;
  handle.__tag = tag;
  return handle as unknown as FileSystemDirectoryHandle;
}

function asyncIteratorFrom<T>(items: T[]): AsyncIterableIterator<T> {
  let index = 0;
  const iterator: AsyncIterableIterator<T> = {
    next: async () => {
      if (index < items.length) {
        return { done: false, value: items[index++] };
      }
      return { done: true, value: undefined as unknown as T };
    },
    [Symbol.asyncIterator]() {
      return iterator;
    },
  };
  return iterator;
}
