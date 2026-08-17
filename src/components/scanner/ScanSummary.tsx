import type { ScanResult } from '../../models/ScanResult';

interface ScanSummaryProps {
  result: ScanResult;
}

export function ScanSummary({ result }: ScanSummaryProps) {
  return (
    <div className="scan-summary">
      <p className="scan-summary__title">Scan complete</p>
      <p>
        AI Skills: {result.skillsCount} &middot; Build Tools: {result.buildToolsCount} &middot;
        Utilities: {result.utilitiesCount}
      </p>
      <p>Total tools: {result.totalTools}</p>
      <p>
        Cache hits: {result.cacheHits} &middot; New: {result.newTools} &middot; Modified:{' '}
        {result.modifiedTools} &middot; Deleted: {result.deletedTools}
      </p>
      {result.cacheWarning && <p className="scan-summary__warning">{result.cacheWarning}</p>}
      {result.errors.length > 0 && (
        <p className="scan-summary__warning">
          Some directories could not be accessed and were skipped ({result.errors.length}).
        </p>
      )}
    </div>
  );
}
