/**
 * Thin wrapper around the browser's File System Access API. This is the only
 * place in the app allowed to call `window.showDirectoryPicker`.
 */

export type FolderSelectionResult =
  | { status: 'selected'; handle: FileSystemDirectoryHandle }
  | { status: 'cancelled' }
  | { status: 'unsupported' }
  | { status: 'error'; message: string };

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

export async function selectCodebaseDirectory(): Promise<FolderSelectionResult> {
  if (!isFileSystemAccessSupported()) {
    return { status: 'unsupported' };
  }

  try {
    const handle = await window.showDirectoryPicker!({ mode: 'read' });
    return { status: 'selected', handle };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    const message = error instanceof Error ? error.message : 'Unknown error selecting folder.';
    return { status: 'error', message };
  }
}

export async function verifyReadPermission(handle: FileSystemDirectoryHandle): Promise<boolean> {
  const options: FileSystemHandlePermissionDescriptor = { mode: 'read' };
  if ((await handle.queryPermission(options)) === 'granted') {
    return true;
  }
  return (await handle.requestPermission(options)) === 'granted';
}
