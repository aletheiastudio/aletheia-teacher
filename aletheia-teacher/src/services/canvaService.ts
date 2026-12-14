export type CanvaPlanTier = 'Canva for Education' | 'Canva Pro';

export interface CanvaConnectionStatus {
  connected: boolean;
  planTier: CanvaPlanTier | null;
  accountEmail: string | null;
  teamName: string | null;
  connectedAt: string | null;
  mode: 'unconfigured' | 'live-oauth';
  message?: string;
}

const CANVA_STORAGE_KEY = 'aletheia-canva-connection';
export const CANVA_STATUS_EVENT = 'aletheia-canva-status-changed';

export const CANVA_EXTERNAL_URLS = {
  education: 'https://www.canva.com/education/',
  home: 'https://www.canva.com/',
} as const;

export function isCanvaOAuthConfigured(): boolean {
  return Boolean((import.meta.env.VITE_CANVA_CLIENT_ID as string | undefined)?.trim());
}

const DEFAULT_DISCONNECTED_STATUS: CanvaConnectionStatus = {
  connected: false,
  planTier: null,
  accountEmail: null,
  teamName: null,
  connectedAt: null,
  mode: isCanvaOAuthConfigured() ? 'live-oauth' : 'unconfigured',
};

function readStoredStatus(): CanvaConnectionStatus {
  if (typeof window === 'undefined') {
    return DEFAULT_DISCONNECTED_STATUS;
  }
  try {
    const raw = window.localStorage.getItem(CANVA_STORAGE_KEY);
    if (!raw) return DEFAULT_DISCONNECTED_STATUS;
    const parsed = JSON.parse(raw) as Partial<CanvaConnectionStatus> & { mode?: string };
    // Never restore legacy offline-mock / dummy sandbox connections
    if (parsed.mode !== 'live-oauth' || !isCanvaOAuthConfigured()) {
      window.localStorage.removeItem(CANVA_STORAGE_KEY);
      return DEFAULT_DISCONNECTED_STATUS;
    }
    if (parsed.connected === true && parsed.accountEmail) {
      return {
        connected: true,
        planTier: parsed.planTier ?? 'Canva for Education',
        accountEmail: parsed.accountEmail,
        teamName: parsed.teamName ?? null,
        connectedAt: parsed.connectedAt ?? null,
        mode: 'live-oauth',
      };
    }
  } catch {
    // Ignore malformed storage
  }
  return DEFAULT_DISCONNECTED_STATUS;
}

function writeStoredStatus(status: CanvaConnectionStatus): void {
  if (typeof window === 'undefined') return;
  try {
    if (!status.connected) {
      window.localStorage.removeItem(CANVA_STORAGE_KEY);
    } else {
      window.localStorage.setItem(CANVA_STORAGE_KEY, JSON.stringify(status));
    }
    window.dispatchEvent(new CustomEvent(CANVA_STATUS_EVENT, { detail: status }));
  } catch {
    // Ignore storage write errors
  }
}

export interface CanvaServiceContract {
  isOAuthConfigured(): boolean;
  getConnectionStatus(): Promise<CanvaConnectionStatus>;
  disconnectAccount(): Promise<CanvaConnectionStatus>;
}

export const canvaService: CanvaServiceContract = {
  isOAuthConfigured: isCanvaOAuthConfigured,

  async getConnectionStatus(): Promise<CanvaConnectionStatus> {
    return readStoredStatus();
  },

  async disconnectAccount(): Promise<CanvaConnectionStatus> {
    writeStoredStatus(DEFAULT_DISCONNECTED_STATUS);
    return DEFAULT_DISCONNECTED_STATUS;
  },
};
