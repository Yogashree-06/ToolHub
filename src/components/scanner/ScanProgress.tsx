import type { ScanProgress } from '../../models/ScanResult';

interface ScanProgressProps {
  progress: ScanProgress | null;
  onCancel: () => void;
}

export function ScanProgressView({ progress, onCancel }: ScanProgressProps) {
  return (
    <div className="scan-progress">
      <p className="scan-progress__title">Scanning codebase&hellip;</p>
      <p>Directories scanned: {progress?.directoriesScanned ?? 0}</p>
      <p>Tools discovered: {progress?.toolsDiscovered ?? 0}</p>
      <p>Processed: {progress?.toolsProcessed ?? 0}</p>
      <p>Cache hits: {progress?.cacheHits ?? 0}</p>
      {progress?.currentDirectory && (
        <p className="scan-progress__current">Current: {progress.currentDirectory}</p>
      )}
      <button type="button" className="scan-progress__cancel" onClick={onCancel}>
        Cancel Scan
      </button>
    </div>
  );
}
