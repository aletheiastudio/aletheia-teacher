import type { AbilityGroup } from '../types/teacher';

export type CanvaPlanTier = 'Canva for Education' | 'Canva Pro';

export interface CanvaConnectionStatus {
  connected: boolean;
  planTier: CanvaPlanTier | null;
  accountEmail: string | null;
  teamName: string | null;
  connectedAt: string | null;
  mode: 'offline-mock' | 'live-oauth';
}

export interface CanvaBrandTemplate {
  id: string;
  title: string;
  category: 'Phonics' | 'Homework' | 'Mathematics' | 'Handwriting';
  tags: string[];
  pageSize: 'A4 Portrait' | 'A4 Landscape';
  autofillFields: string[];
  description: string;
  lastUpdated: string;
}

export interface CanvaAutofillRequest {
  templateId: string;
  weekLabel: string;
  themeTitle: string;
  abilityGroups: AbilityGroup[];
  phonicsWords: string[];
  sightWords: string[];
  mathsDrillTitle: string;
  mathsItems: string[];
}

export interface CanvaAutofillJob {
  jobId: string;
  templateId: string;
  templateTitle: string;
  status: 'completed' | 'in_progress' | 'failed';
  createdAt: string;
  designId: string;
  editUrl: string;
  exportFileName: string;
  injectedFieldCount: number;
  summary: string;
  request: CanvaAutofillRequest;
}

const CANVA_STORAGE_KEY = 'aletheia-canva-connection';
export const CANVA_STATUS_EVENT = 'aletheia-canva-status-changed';

const DEFAULT_DISCONNECTED_STATUS: CanvaConnectionStatus = {
  connected: false,
  planTier: null,
  accountEmail: null,
  teamName: null,
  connectedAt: null,
  mode: 'offline-mock',
};

const MOCK_BRAND_TEMPLATES: CanvaBrandTemplate[] = [
  {
    id: 'bt-grade2-phonics-cards',
    title: 'Grade 2 Phonics Flashcards',
    category: 'Phonics',
    tags: ['#grade-2', '#phonics', '#sh-digraph', '#a4-cutout'],
    pageSize: 'A4 Portrait',
    autofillFields: ['week_label', 'phonics_words', 'sight_words', 'group_badges'],
    description:
      'High-contrast cut-out A4 flashcards for Foundation Phase word walls and mat blending drills.',
    lastUpdated: '2026-02-05',
  },
  {
    id: 'bt-weekly-homework-sheet',
    title: 'Weekly Homework Sheet',
    category: 'Homework',
    tags: ['#grade-2', '#homework', '#caps-term1', '#parent-friendly'],
    pageSize: 'A4 Portrait',
    autofillFields: ['week_label', 'theme_title', 'phonics_words', 'sight_words', 'maths_drill'],
    description:
      'Clean take-home CAPS Term 1 sheet with phonics practice, sight words, and parent sign-off.',
    lastUpdated: '2026-02-08',
  },
  {
    id: 'bt-rands-cents-maths',
    title: 'Rands & Cents Maths Worksheet',
    category: 'Mathematics',
    tags: ['#maths', '#sa-coins', '#0-50', '#dbe-aligned'],
    pageSize: 'A4 Portrait',
    autofillFields: ['week_label', 'group_badges', 'maths_drill_title', 'maths_items'],
    description:
      'South African coin recognition (10c–R5) and skip-counting practice sheet for Grade 2.',
    lastUpdated: '2026-02-07',
  },
  {
    id: 'bt-handwriting-strips',
    title: '17mm Handwriting Strip Pack',
    category: 'Handwriting',
    tags: ['#handwriting', '#17mm-lines', '#foundation-phase'],
    pageSize: 'A4 Landscape',
    autofillFields: ['week_label', 'phonics_words', 'group_badges'],
    description:
      'Ruled 17mm Foundation Phase handwriting strips pre-filled with weekly digraph words.',
    lastUpdated: '2026-02-03',
  },
];

function readStoredStatus(): CanvaConnectionStatus {
  if (typeof window === 'undefined') {
    return DEFAULT_DISCONNECTED_STATUS;
  }
  try {
    const raw = window.localStorage.getItem(CANVA_STORAGE_KEY);
    if (!raw) return DEFAULT_DISCONNECTED_STATUS;
    const parsed = JSON.parse(raw) as CanvaConnectionStatus;
    if (typeof parsed.connected === 'boolean') {
      return parsed;
    }
  } catch {
    // Ignore malformed storage
  }
  return DEFAULT_DISCONNECTED_STATUS;
}

function writeStoredStatus(status: CanvaConnectionStatus): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CANVA_STORAGE_KEY, JSON.stringify(status));
    window.dispatchEvent(new CustomEvent(CANVA_STATUS_EVENT, { detail: status }));
  } catch {
    // Ignore storage write errors
  }
}

export interface CanvaServiceContract {
  getConnectionStatus(): Promise<CanvaConnectionStatus>;
  connectAccount(planTier?: CanvaPlanTier): Promise<CanvaConnectionStatus>;
  disconnectAccount(): Promise<CanvaConnectionStatus>;
  listBrandTemplates(): Promise<CanvaBrandTemplate[]>;
  runAutofillJob(request: CanvaAutofillRequest): Promise<CanvaAutofillJob>;
  downloadExportPdf(job: CanvaAutofillJob): void;
}

export const canvaService: CanvaServiceContract = {
  async getConnectionStatus(): Promise<CanvaConnectionStatus> {
    return readStoredStatus();
  },

  async connectAccount(planTier: CanvaPlanTier = 'Canva for Education'): Promise<CanvaConnectionStatus> {
    // Placeholder for future Canva Connect OAuth PKCE flow when VITE_CANVA_CLIENT_ID is set
    await new Promise((resolve) => window.setTimeout(resolve, 260));
    const hasLiveClientId = Boolean(
      (import.meta.env.VITE_CANVA_CLIENT_ID as string | undefined)?.trim(),
    );

    const status: CanvaConnectionStatus = {
      connected: true,
      planTier,
      accountEmail: 'n.mokoena@proteadalprimary.co.za',
      teamName: 'Proteadal Primary — Foundation Phase',
      connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mode: hasLiveClientId ? 'live-oauth' : 'offline-mock',
    };

    writeStoredStatus(status);
    return status;
  },

  async disconnectAccount(): Promise<CanvaConnectionStatus> {
    writeStoredStatus(DEFAULT_DISCONNECTED_STATUS);
    return DEFAULT_DISCONNECTED_STATUS;
  },

  async listBrandTemplates(): Promise<CanvaBrandTemplate[]> {
    return structuredClone(MOCK_BRAND_TEMPLATES);
  },

  async runAutofillJob(request: CanvaAutofillRequest): Promise<CanvaAutofillJob> {
    await new Promise((resolve) => window.setTimeout(resolve, 480));
    const template =
      MOCK_BRAND_TEMPLATES.find((t) => t.id === request.templateId) ?? MOCK_BRAND_TEMPLATES[0];

    const designId = `DAF_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    const safeSlug = template.title.toLowerCase().replace(/[^a-z0-9]+/g, '_');

    return {
      jobId: `job_${Date.now()}`,
      templateId: template.id,
      templateTitle: template.title,
      status: 'completed',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      designId,
      editUrl: `https://www.canva.com/design/${designId}/edit?utm_source=aletheia-teacher`,
      exportFileName: `Grade2B_T1W4_${safeSlug}_A4.pdf`,
      injectedFieldCount:
        request.phonicsWords.length + request.sightWords.length + request.mathsItems.length,
      summary: `Injected ${request.phonicsWords.length} phonics words, ${request.sightWords.length} sight words, and ${request.mathsItems.length} Maths items into "${template.title}".`,
      request: structuredClone(request),
    };
  },

  downloadExportPdf(job: CanvaAutofillJob): void {
    // In offline mock mode, trigger the browser's native A4 Print / Save as PDF dialog
    // so the teacher gets a crisp A4 PDF of the autofilled Canva preview immediately.
    if (typeof window !== 'undefined') {
      const previousTitle = document.title;
      document.title = job.exportFileName.replace(/\.pdf$/i, '');
      window.print();
      window.setTimeout(() => {
        document.title = previousTitle;
      }, 300);
    }
  },
};
