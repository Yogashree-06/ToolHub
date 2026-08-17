import type { ScanProgress, ScanResult } from '../models/ScanResult';

/** Messages the main thread sends to the scanner worker. */
export type ScannerWorkerRequest =
  | { type: 'START_SCAN'; directoryHandle: FileSystemDirectoryHandle }
  | { type: 'CANCEL_SCAN' };

/** Messages the scanner worker sends back to the main thread. */
export type ScannerWorkerResponse =
  | { type: 'SCAN_STARTED' }
  | { type: 'SCAN_PROGRESS'; progress: ScanProgress }
  | { type: 'SCAN_WARNING'; message: string }
  | { type: 'SCAN_ERROR'; message: string }
  | { type: 'SCAN_COMPLETED'; result: ScanResult }
  | { type: 'SCAN_CANCELLED' };
