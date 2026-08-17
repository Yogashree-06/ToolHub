import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScanProgress, ScanResult } from '../models/ScanResult';
import type { ScannerWorkerRequest, ScannerWorkerResponse } from '../workers/workerMessages';

export type ScanStatus = 'idle' | 'scanning' | 'done' | 'error' | 'cancelled';

export interface UseScannerWorkerState {
  status: ScanStatus;
  progress: ScanProgress | null;
  result: ScanResult | null;
  error: string | null;
  warning: string | null;
  scan: (root: FileSystemDirectoryHandle) => void;
  cancel: () => void;
  reset: () => void;
}

const WORKER_CRASHED_MESSAGE = 'Scanning stopped unexpectedly. Please try again.';
const SCAN_FAILED_MESSAGE = 'Scanning could not be completed. Please check folder permissions and try again.';

function createScannerWorker(): Worker {
  return new Worker(new URL('../workers/scanner.worker.ts', import.meta.url), { type: 'module' });
}

/**
 * Owns a single scanner Web Worker for the lifetime of this hook (reused across
 * scans/Refreshes, recreated lazily if it crashes) and translates its messages
 * into React state. The main thread never walks the directory tree itself.
 */
export function useScannerWorker(): UseScannerWorkerState {
  const workerRef = useRef<Worker | null>(null);
  const [status, setStatus] = useState<ScanStatus>('idle');
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const handleMessage = useCallback((message: ScannerWorkerResponse) => {
    switch (message.type) {
      case 'SCAN_STARTED':
        setStatus('scanning');
        setError(null);
        setWarning(null);
        setProgress(null);
        break;
      case 'SCAN_PROGRESS':
        setProgress(message.progress);
        break;
      case 'SCAN_WARNING':
        setWarning(message.message);
        break;
      case 'SCAN_ERROR':
        console.error('[ToolHub][Worker]', message.message);
        setError(SCAN_FAILED_MESSAGE);
        setStatus('error');
        break;
      case 'SCAN_COMPLETED':
        setResult(message.result);
        setStatus('done');
        break;
      case 'SCAN_CANCELLED':
        setStatus('cancelled');
        setProgress(null);
        setResult(null);
        break;
      default:
        break;
    }
  }, []);

  const handleCrash = useCallback(() => {
    setError(WORKER_CRASHED_MESSAGE);
    setStatus('error');
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  const getWorker = useCallback((): Worker => {
    if (!workerRef.current) {
      const worker = createScannerWorker();
      worker.onmessage = (event: MessageEvent<ScannerWorkerResponse>) => handleMessage(event.data);
      worker.onerror = handleCrash;
      worker.onmessageerror = handleCrash;
      workerRef.current = worker;
    }
    return workerRef.current;
  }, [handleMessage, handleCrash]);

  const scan = useCallback(
    (root: FileSystemDirectoryHandle) => {
      const worker = getWorker();
      setStatus('scanning');
      setProgress(null);
      setResult(null);
      setError(null);
      setWarning(null);
      const request: ScannerWorkerRequest = { type: 'START_SCAN', directoryHandle: root };
      worker.postMessage(request);
    },
    [getWorker],
  );

  const cancel = useCallback(() => {
    const request: ScannerWorkerRequest = { type: 'CANCEL_SCAN' };
    workerRef.current?.postMessage(request);
  }, []);

  const reset = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    setStatus('idle');
    setProgress(null);
    setResult(null);
    setError(null);
    setWarning(null);
  }, []);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  return { status, progress, result, error, warning, scan, cancel, reset };
}
