import { useCallback, useState } from 'react';
import type { ScanProgress, ScanResult } from '../models/ScanResult';
import { scanCodebase } from '../services/scanner/ToolScanner';
import { toErrorMessage } from '../utils/errorUtils';

export type ScanStatus = 'idle' | 'scanning' | 'done' | 'error';

export interface UseToolScannerState {
  status: ScanStatus;
  progress: ScanProgress | null;
  result: ScanResult | null;
  error: string | null;
  scan: (root: FileSystemDirectoryHandle) => Promise<void>;
  reset: () => void;
}

export function useToolScanner(): UseToolScannerState {
  const [status, setStatus] = useState<ScanStatus>('idle');
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scan = useCallback(async (root: FileSystemDirectoryHandle) => {
    setStatus('scanning');
    setError(null);
    setProgress(null);
    setResult(null);
    try {
      const scanResult = await scanCodebase(root, setProgress);
      setResult(scanResult);
      setStatus('done');
    } catch (err) {
      setError(toErrorMessage(err));
      setStatus('error');
    }
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setProgress(null);
    setResult(null);
    setError(null);
  }, []);

  return { status, progress, result, error, scan, reset };
}
