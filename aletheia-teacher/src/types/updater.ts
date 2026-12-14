export type UpdaterStatusKind =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'progress'
  | 'downloaded'
  | 'error'
  | 'dev-mode';

export interface UpdaterStatusPayload {
  status: UpdaterStatusKind;
  currentVersion: string;
  availableVersion?: string;
  releaseDate?: string;
  percent?: number;
  bytesPerSecond?: number;
  transferred?: number;
  total?: number;
  message?: string;
  feedUrl: string;
  checkedAt?: string;
}

export interface AletheiaUpdaterBridge {
  getStatus: () => Promise<UpdaterStatusPayload>;
  checkForUpdates: () => Promise<UpdaterStatusPayload>;
  downloadUpdate: () => Promise<UpdaterStatusPayload>;
  quitAndInstall: () => Promise<void>;
  onStatusChange: (callback: (payload: UpdaterStatusPayload) => void) => () => void;
}

export interface SavePdfOptions {
  landscape?: boolean;
  defaultFileName?: string;
}

export interface SavePdfResult {
  ok: boolean;
  canceled?: boolean;
  filePath?: string;
  error?: string;
}

export interface AletheiaPrintBridge {
  savePdf: (options?: SavePdfOptions) => Promise<SavePdfResult>;
}

declare global {
  interface Window {
    aletheiaUpdater?: AletheiaUpdaterBridge;
    aletheiaPrint?: AletheiaPrintBridge;
  }
}
