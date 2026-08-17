import { useState } from 'react';
import {
  isFileSystemAccessSupported,
  selectCodebaseDirectory,
} from '../../services/filesystem/FileSystemService';

interface FolderSelectorProps {
  onSelected: (handle: FileSystemDirectoryHandle) => void;
}

export function FolderSelector({ onSelected }: FolderSelectorProps) {
  const [error, setError] = useState<string | null>(null);
  const supported = isFileSystemAccessSupported();

  async function handleClick() {
    setError(null);
    const result = await selectCodebaseDirectory();

    switch (result.status) {
      case 'selected':
        onSelected(result.handle);
        break;
      case 'cancelled':
        break;
      case 'unsupported':
        setError(
          'Local folder scanning requires a supported desktop browser such as Microsoft Edge or Google Chrome.',
        );
        break;
      case 'error':
        setError(result.message);
        break;
    }
  }

  return (
    <div className="folder-selector">
      <button
        type="button"
        className="folder-selector__button"
        onClick={handleClick}
        disabled={!supported}
      >
        Select Codebase
      </button>
      {!supported && (
        <p className="folder-selector__warning">
          Local folder scanning requires a supported desktop browser such as Microsoft Edge or
          Google Chrome.
        </p>
      )}
      {error && supported && <p className="folder-selector__warning">{error}</p>}
    </div>
  );
}
