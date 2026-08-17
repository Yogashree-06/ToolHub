import { scanCodebase } from '../services/scanner/ToolScanner';
import { toErrorMessage } from '../utils/errorUtils';
import type { ScannerWorkerRequest, ScannerWorkerResponse } from './workerMessages';

// TS's DOM lib (used by the rest of this app) and the "webworker" lib are mutually exclusive
// in one tsconfig, so `self` is narrowed through a minimal local interface instead of relying
// on DedicatedWorkerGlobalScope typings.
interface ScannerWorkerGlobal {
  postMessage(message: ScannerWorkerResponse): void;
  onmessage: ((event: MessageEvent<ScannerWorkerRequest>) => void) | null;
}

const workerScope = self as unknown as ScannerWorkerGlobal;

// Send progress at most a few times a second so a huge repository can't flood the main thread.
const PROGRESS_INTERVAL_MS = 250;

let cancelRequested = false;
let scanInProgress = false;

function post(message: ScannerWorkerResponse): void {
  workerScope.postMessage(message);
}

async function runScan(directoryHandle: FileSystemDirectoryHandle): Promise<void> {
  cancelRequested = false;
  scanInProgress = true;
  post({ type: 'SCAN_STARTED' });

  let lastProgressAt = 0;

  try {
    const result = await scanCodebase(
      directoryHandle,
      (progress) => {
        const now = Date.now();
        if (now - lastProgressAt >= PROGRESS_INTERVAL_MS) {
          lastProgressAt = now;
          post({ type: 'SCAN_PROGRESS', progress });
        }
      },
      {
        isCancelled: () => cancelRequested,
        onWarning: (message) => post({ type: 'SCAN_WARNING', message }),
      },
    );

    if (cancelRequested) {
      post({ type: 'SCAN_CANCELLED' });
      return;
    }

    post({ type: 'SCAN_COMPLETED', result });
  } catch (error) {
    post({ type: 'SCAN_ERROR', message: toErrorMessage(error) });
  } finally {
    scanInProgress = false;
  }
}

workerScope.onmessage = (event) => {
  const message = event.data;
  switch (message.type) {
    case 'START_SCAN':
      if (!scanInProgress) {
        void runScan(message.directoryHandle);
      }
      break;
    case 'CANCEL_SCAN':
      cancelRequested = true;
      break;
    default:
      break;
  }
};
