import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  Copy,
  ExternalLink,
  FolderUp,
  KeyRound,
  Languages,
  Lock,
  MessageSquarePlus,
  Palette,
  RefreshCw,
  RotateCw,
  School,
  ShieldCheck,
  Sparkles,
  Type,
  Unlink,
  Upload,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useI18n } from '../i18n/LanguageContext';
import type { UiLanguage } from '../i18n/translations';
import {
  exportLocalBackupPackJson,
  restoreLocalBackupPackFile,
} from '../services/backupService';
import {
  CANVA_EXTERNAL_URLS,
  canvaService,
  type CanvaConnectionStatus,
} from '../services/canvaService';
import {
  APP_SEMVER,
  APP_VERSION_LABEL,
  DEFAULT_R2_UPDATE_URL,
  dataProvider,
} from '../services/dataProvider';
import {
  AI_PROVIDER_ORDER,
  AI_PROVIDER_PRESETS,
  getActiveProviderLabel,
  getAiConfig,
  getStoredAiApiKey,
  isAiConfigured,
  saveAiConfig,
  setStoredAiApiKey,
  testAiConnection,
  type AiProviderId,
} from '../services/geminiAssistant';
import type { AppSettings, FoundationGrade } from '../types/teacher';
import type { UpdaterStatusPayload } from '../types/updater';
import '../styles/pages.css';
import '../styles/document-onboarding.css';

type SettingsTab = 'classroom' | 'onboarding' | 'gemini' | 'canva' | 'security' | 'updates';

const SA_LANGUAGES = [
  'English',
  'Afrikaans',
  'isiXhosa',
  'isiZulu',
  'Sepedi',
  'Sesotho',
  'Setswana',
] as const;

interface SettingsViewProps {
  onOpenOnboarding: () => void;
  onOpenFeedback: () => void;
  onQuickLock: () => void;
}

export function SettingsView({
  onOpenOnboarding,
  onOpenFeedback,
  onQuickLock,
}: SettingsViewProps) {
  const { lang, setLang, t } = useI18n();
  const [activeTab, setActiveTab] = useState<SettingsTab>('classroom');
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Gemini state
  // AI provider state (Gemini / Groq / OpenRouter / Local)
  const [aiProvider, setAiProvider] = useState<AiProviderId>(() => getAiConfig().provider);
  const [aiBaseUrl, setAiBaseUrl] = useState(() => getAiConfig().baseUrl);
  const [aiModel, setAiModel] = useState(() => getAiConfig().model);
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getStoredAiApiKey());
  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiTestMsg, setGeminiTestMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Backup & Sample Classroom state
  const [sampleActive, setSampleActive] = useState<boolean>(() =>
    dataProvider.isSampleClassroomActive(),
  );
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [copiedDiag, setCopiedDiag] = useState(false);

  const handleCopyDiagnostics = async () => {
    const cfg = getAiConfig();
    const configured = isAiConfigured();
    const diagLines = [
      `AletheiaTeacher Diagnostics (POPIA-Safe • No Learner Data or API Keys)`,
      `Version: ${updaterState.currentVersion || APP_SEMVER} (${APP_VERSION_LABEL})`,
      `Platform: ${typeof navigator !== 'undefined' ? navigator.platform : 'Windows'}`,
      `UI Language: ${lang.toUpperCase()}`,
      `Active Grade/Term: Grade ${settings?.grade ?? 2} • Term ${settings?.term ?? 1}`,
      `AI Provider Mode: ${configured ? `${getActiveProviderLabel()} (${cfg.model})` : 'Offline CAPS Fallback (No key set)'}`,
      `Workspace Mode: ${dataProvider.isSampleClassroomActive() ? 'Sample Classroom Active' : 'Clean Local Production'}`,
      `Updater Status: ${updaterState.status}`,
      `Timestamp: ${new Date().toISOString()}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(diagLines);
    } catch {
      // ignore clipboard errors
    }
    setCopiedDiag(true);
    flashSaved('Diagnostic / Version info copied (POPIA-safe, zero keys or learner data).');
    window.setTimeout(() => setCopiedDiag(false), 2000);
  };

  const handleRestoreBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const res = await restoreLocalBackupPackFile(file);
    setBackupMsg(res.message);
    event.target.value = '';
    if (res.ok) {
      window.setTimeout(() => window.location.reload(), 900);
    }
  };

  // Canva state
  const [canvaStatus, setCanvaStatus] = useState<CanvaConnectionStatus | null>(null);

  // Cloudflare R2 Electron Auto-Updater state
  const [updaterState, setUpdaterState] = useState<UpdaterStatusPayload>({
    status: 'idle',
    currentVersion: APP_SEMVER,
    feedUrl: DEFAULT_R2_UPDATE_URL,
    message: 'Ready to check Cloudflare R2 release channel.',
  });
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [downloadingUpdate, setDownloadingUpdate] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([dataProvider.getSettings(), canvaService.getConnectionStatus()]).then(
      ([loadedSettings, loadedCanva]) => {
        if (!active) return;
        setSettings(loadedSettings);
        setCanvaStatus(loadedCanva);
      },
    );

    const bridge = window.aletheiaUpdater;
    let unsubscribe: (() => void) | undefined;
    if (bridge) {
      void bridge.getStatus().then((initial) => {
        if (active) setUpdaterState(initial);
      });
      unsubscribe = bridge.onStatusChange((payload) => {
        if (!active) return;
        setUpdaterState(payload);
        if (payload.status !== 'checking') {
          setCheckingUpdate(false);
        }
        if (payload.status === 'downloaded' || payload.status === 'error') {
          setDownloadingUpdate(false);
        }
      });
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const flashSaved = (msg: string) => {
    setSavedBanner(msg);
    window.setTimeout(() => setSavedBanner(null), 2200);
  };

  const handleSaveClassroom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settings) return;
    const updated = await dataProvider.updateSettings({
      grade: settings.grade,
      term: settings.term,
      academicYear: settings.academicYear,
      schoolName: settings.schoolName,
      emisNumber: settings.emisNumber,
      className: settings.className,
      teacherName: settings.teacherName,
      languageOfInstruction: settings.languageOfInstruction,
      firstAdditionalLanguage: settings.firstAdditionalLanguage,
      schoolFontName: settings.schoolFontName || 'Century Gothic',
      schoolFontDataUrl: settings.schoolFontDataUrl,
    });
    setSettings(updated);
    flashSaved('Classroom, Dual-Language (HL/FAL) & Typography defaults saved.');
  };

  const handleFontUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !settings) return;
    const fontBaseName = file.name.replace(/\.(ttf|otf)$/i, '').trim() || 'School Print Font';
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
      setSettings((prev) =>
        prev
          ? {
              ...prev,
              schoolFontName: fontBaseName,
              schoolFontDataUrl: dataUrl,
            }
          : prev,
      );
      flashSaved(`Loaded school font "${fontBaseName}". Click Save Classroom Defaults to keep it.`);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleSelectProvider = (next: AiProviderId) => {
    const cfg = getAiConfig(next);
    setAiProvider(next);
    setAiBaseUrl(cfg.baseUrl);
    setAiModel(cfg.model);
    setApiKeyDraft(getStoredAiApiKey(next));
    setGeminiTestMsg(null);
  };

  const handleSaveGemini = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settings) return;
    saveAiConfig({ provider: aiProvider, baseUrl: aiBaseUrl, model: aiModel });
    setStoredAiApiKey(apiKeyDraft, aiProvider);
    const updated = await dataProvider.updateSettings({
      aiProvider,
      aiBaseUrl,
      aiModel,
      popiaAnonymize: settings.popiaAnonymize,
    });
    setSettings(updated);
    flashSaved('AI Assistant settings saved locally.');
  };

  const handleTestGemini = async () => {
    setTestingGemini(true);
    const res = await testAiConnection({
      provider: aiProvider,
      baseUrl: aiBaseUrl,
      model: aiModel,
      apiKey: apiKeyDraft,
    });
    setGeminiTestMsg({ ok: res.ok, text: res.message });
    setTestingGemini(false);
  };

  const handleDisconnectCanva = async () => {
    const updated = await canvaService.disconnectAccount();
    setCanvaStatus(updated);
    flashSaved('Disconnected Canva account.');
  };

  const handleSaveSecurity = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settings) return;
    const updated = await dataProvider.updateSettings({
      pinLockEnabled: settings.pinLockEnabled,
      localPin: settings.localPin.trim() || '1234',
      idleAutoLockMinutes: settings.idleAutoLockMinutes,
    });
    setSettings(updated);
    flashSaved('Security & lock preferences saved.');
  };

  const handleCheckForUpdates = async () => {
    setCheckingUpdate(true);
    if (!window.aletheiaUpdater) {
      window.setTimeout(() => {
        setUpdaterState({
          status: 'dev-mode',
          currentVersion: APP_SEMVER,
          feedUrl: DEFAULT_R2_UPDATE_URL,
          checkedAt: new Date().toLocaleTimeString(),
          message:
            'Running in browser preview. Auto-updates via Cloudflare R2 activate automatically inside the installed Windows desktop app.',
        });
        setCheckingUpdate(false);
      }, 350);
      return;
    }
    const result = await window.aletheiaUpdater.checkForUpdates();
    setUpdaterState(result);
    setCheckingUpdate(false);
  };

  const handleDownloadUpdate = async () => {
    if (!window.aletheiaUpdater) return;
    setDownloadingUpdate(true);
    const result = await window.aletheiaUpdater.downloadUpdate();
    setUpdaterState(result);
  };

  const handleInstallUpdate = async () => {
    if (!window.aletheiaUpdater) return;
    await window.aletheiaUpdater.quitAndInstall();
  };

  if (!settings) {
    return (
      <div className="page-stack">
        <div className="surface-card" style={{ padding: '1.5rem' }}>
          Loading Settings…
        </div>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <BrandLogo size={52} />
          <div>
          <h1 className="page-title">{t('settings.title')}</h1>
          <p className="page-subtitle">{t('settings.subtitle')}</p>
          </div>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span className="count-chip">
            {APP_SEMVER} ({APP_VERSION_LABEL})
          </span>
          {savedBanner && (
            <span className="status-pill status-pill--on-track">
              <CheckCircle2 size={14} /> {savedBanner}
            </span>
          )}
        </div>
      </div>

      {/* Settings Tabs */}
      <div
        className="studio-mode-tabs"
        role="tablist"
        aria-label="Settings sections"
        style={{ flexWrap: 'wrap' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'classroom'}
          className={`studio-mode-tab ${activeTab === 'classroom' ? 'studio-mode-tab--active' : ''}`.trim()}
          onClick={() => setActiveTab('classroom')}
        >
          <School size={15} /> {t('settings.tab.classroom')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'onboarding'}
          className={`studio-mode-tab ${activeTab === 'onboarding' ? 'studio-mode-tab--active' : ''}`.trim()}
          onClick={() => setActiveTab('onboarding')}
        >
          <FolderUp size={15} /> {t('settings.tab.onboarding')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'gemini'}
          className={`studio-mode-tab ${activeTab === 'gemini' ? 'studio-mode-tab--active' : ''}`.trim()}
          onClick={() => setActiveTab('gemini')}
        >
          <Sparkles size={15} /> {t('settings.tab.gemini')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'canva'}
          className={`studio-mode-tab ${activeTab === 'canva' ? 'studio-mode-tab--active' : ''}`.trim()}
          onClick={() => setActiveTab('canva')}
        >
          <Palette size={15} /> {t('settings.tab.canva')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'security'}
          className={`studio-mode-tab ${activeTab === 'security' ? 'studio-mode-tab--active' : ''}`.trim()}
          onClick={() => setActiveTab('security')}
        >
          <Lock size={15} /> {t('settings.tab.security')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'updates'}
          className={`studio-mode-tab ${activeTab === 'updates' ? 'studio-mode-tab--active' : ''}`.trim()}
          onClick={() => setActiveTab('updates')}
        >
          <CloudDownload size={15} /> {t('settings.tab.updates')}
        </button>
      </div>

      {/* Tab 1: Classroom, Dual-Language (HL/FAL) & Typography Defaults */}
      {activeTab === 'classroom' && (
        <form className="planner-card" onSubmit={handleSaveClassroom}>
          <h2 style={{ margin: 0, fontSize: '1.02rem' }}>
            Classroom, Dual-Language (HL &amp; FAL) &amp; Typography Defaults
          </h2>
          <p className="page-subtitle" style={{ margin: 0 }}>
            Switching Grade 1, 2, or 3 updates CAPS presets across the app. Home Language (HL) and
            First Additional Language (FAL) automatically power bilingual flashcards, vocabulary
            sheets, and parent letters in Document Studio.
          </p>

          <div className="wizard-form-grid">
            <div className="control-group">
              <label htmlFor="set-ui-lang" className="control-label">
                {t('settings.uiLangLabel')}
              </label>
              <select
                id="set-ui-lang"
                className="control-select"
                value={lang}
                onChange={(e) => {
                  setLang(e.target.value as UiLanguage);
                  flashSaved(
                    e.target.value === 'af'
                      ? 'Toep-taal na Afrikaans oorgeskakel.'
                      : 'App interface language switched to English.',
                  );
                }}
              >
                <option value="en">English (EN)</option>
                <option value="af">Afrikaans (AF)</option>
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="set-grade" className="control-label">
                Active Grade
              </label>
              <select
                id="set-grade"
                className="control-select"
                value={settings.grade}
                onChange={(e) =>
                  setSettings({ ...settings, grade: Number(e.target.value) as FoundationGrade })
                }
              >
                <option value={1}>Grade 1 (Foundation Phase)</option>
                <option value={2}>Grade 2 (Foundation Phase)</option>
                <option value={3}>Grade 3 (Foundation Phase)</option>
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="set-term" className="control-label">
                Active CAPS Term
              </label>
              <select
                id="set-term"
                className="control-select"
                value={settings.term}
                onChange={(e) =>
                  setSettings({ ...settings, term: Number(e.target.value) as 1 | 2 | 3 | 4 })
                }
              >
                <option value={1}>Term 1</option>
                <option value={2}>Term 2</option>
                <option value={3}>Term 3</option>
                <option value={4}>Term 4</option>
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="set-school-name" className="control-label">
                School Name
              </label>
              <input
                id="set-school-name"
                type="text"
                className="theme-input"
                value={settings.schoolName}
                onChange={(e) => setSettings({ ...settings, schoolName: e.target.value })}
                placeholder="e.g., Proteadal Primary School"
              />
            </div>

            <div className="control-group">
              <label htmlFor="set-emis" className="control-label">
                School EMIS Number (CEMIS / WCED)
              </label>
              <input
                id="set-emis"
                type="text"
                className="theme-input"
                value={settings.emisNumber}
                onChange={(e) => setSettings({ ...settings, emisNumber: e.target.value })}
                placeholder="e.g., 010412345"
              />
            </div>

            <div className="control-group">
              <label htmlFor="set-class-name" className="control-label">
                Class Name
              </label>
              <input
                id="set-class-name"
                type="text"
                className="theme-input"
                value={settings.className}
                onChange={(e) => setSettings({ ...settings, className: e.target.value })}
                placeholder={`e.g., ${settings.grade}B`}
              />
            </div>

            <div className="control-group">
              <label htmlFor="set-teacher-name" className="control-label">
                Teacher Name
              </label>
              <input
                id="set-teacher-name"
                type="text"
                className="theme-input"
                value={settings.teacherName}
                onChange={(e) => setSettings({ ...settings, teacherName: e.target.value })}
                placeholder="e.g., Ms. N. Mokoena"
              />
            </div>

            <div className="control-group">
              <label
                htmlFor="set-lolt"
                className="control-label"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Languages size={13} className="accent-primary" /> Home Language (HL / LoLT)
              </label>
              <select
                id="set-lolt"
                className="control-select"
                value={settings.languageOfInstruction}
                onChange={(e) =>
                  setSettings({ ...settings, languageOfInstruction: e.target.value })
                }
              >
                {SA_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-group">
              <label
                htmlFor="set-fal"
                className="control-label"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Languages size={13} className="accent-secondary" /> First Additional Language (FAL)
              </label>
              <select
                id="set-fal"
                className="control-select"
                value={settings.firstAdditionalLanguage}
                onChange={(e) =>
                  setSettings({ ...settings, firstAdditionalLanguage: e.target.value })
                }
              >
                {SA_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="set-year" className="control-label">
                Academic Year
              </label>
              <input
                id="set-year"
                type="number"
                className="theme-input"
                value={settings.academicYear}
                onChange={(e) =>
                  setSettings({ ...settings, academicYear: Number(e.target.value) || 2026 })
                }
              />
            </div>

            <div className="control-group">
              <label
                htmlFor="set-school-font"
                className="control-label"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Type size={13} className="accent-primary" /> Foundation Phase Print Font
              </label>
              <select
                id="set-school-font"
                className="control-select"
                value={settings.schoolFontName || 'Teachers Pet'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    schoolFontName: e.target.value,
                    schoolFontDataUrl:
                      ['Teachers Pet', 'ABC Junior Typing', 'Century Gothic', 'Comic Neue'].includes(
                        e.target.value,
                      )
                        ? undefined
                        : settings.schoolFontDataUrl,
                  })
                }
              >
                <option value="Teachers Pet">Teachers Pet (Single-Storey Foundation Phase)</option>
                <option value="ABC Junior Typing">ABC Junior Typing (Single-Storey Print)</option>
                <option value="Century Gothic">Century Gothic (Single-Storey Print)</option>
                <option value="Comic Neue">Comic Neue (Foundation Phase Friendly)</option>
                {settings.schoolFontName &&
                  !['Teachers Pet', 'ABC Junior Typing', 'Century Gothic', 'Comic Neue'].includes(
                    settings.schoolFontName,
                  ) && (
                    <option value={settings.schoolFontName}>
                      {settings.schoolFontName} (Uploaded School Font)
                    </option>
                  )}
              </select>
            </div>
          </div>

          <div
            className="inset-panel"
            style={{
              padding: '0.8rem 0.95rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.65rem',
            }}
          >
            <div>
              <strong style={{ fontSize: '0.84rem', display: 'block' }}>
                Upload Custom School Foundation Phase Font (.ttf / .otf)
              </strong>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                Active font: <strong>{settings.schoolFontName || 'Teachers Pet'}</strong> — uses
                single-storey &ldquo;a&rdquo; and &ldquo;t&rdquo; forms for early readers.
              </span>
            </div>
            <label className="action-btn" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> Upload .ttf / .otf
              <input
                type="file"
                accept=".ttf,.otf"
                onChange={handleFontUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <div>
            <button type="submit" className="action-btn action-btn--primary">
              {t('settings.saveClassroom')}
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: School Setup & Document Upload Wizard */}
      {activeTab === 'onboarding' && (
        <section className="planner-card">
          <h2 style={{ margin: 0, fontSize: '1.02rem' }}>
            School Setup &amp; Document Upload Wizard
          </h2>
          <p className="page-subtitle" style={{ margin: 0 }}>
            Upload your school&apos;s CAPS ATP, mark sheets, blank SIAS forms, or Foundation Phase
            fonts so Gemini can tailor your workspace automatically.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <button
              type="button"
              className="action-btn action-btn--primary"
              onClick={onOpenOnboarding}
            >
              <FolderUp size={15} /> Launch 4-Step Onboarding &amp; Upload Wizard
            </button>

            <button type="button" className="action-btn" onClick={onOpenFeedback}>
              <MessageSquarePlus size={15} /> Send {APP_VERSION_LABEL} Classroom Feedback
            </button>

            <button type="button" className="action-btn" onClick={() => void handleCopyDiagnostics()}>
              <Copy size={15} /> {copiedDiag ? 'Diagnostics Copied!' : 'Copy Diagnostic / Version Info'}
            </button>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-default)', margin: '0.5rem 0' }} />

          <h3 style={{ margin: 0, fontSize: '0.96rem' }}>
            One-Click Local Backup &amp; Restore Class Pack (.json)
          </h3>
          <p className="page-subtitle" style={{ margin: 0 }}>
            Back up or restore all local classroom data on your Windows PC — class roster, custom
            timetable, rotation stations, guided reading logs, ATP milestones, SIAS notes, saved
            drafts, fonts &amp; EN/AF preferences. Zero cloud accounts required; API keys are
            excluded for safety.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
            <button
              type="button"
              className="action-btn action-btn--primary"
              onClick={() => {
                const res = exportLocalBackupPackJson();
                setBackupMsg(`Exported ${res.filename} (${res.keyCount} local classroom sections).`);
              }}
            >
              <CloudDownload size={15} /> Export Backup Class Pack (.json)
            </button>

            <label className="action-btn" style={{ cursor: 'pointer' }}>
              <Upload size={15} /> Restore Class Pack (.json)
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleRestoreBackup(e)}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          {backupMsg && (
            <div className="status-pill status-pill--on-track" style={{ alignSelf: 'flex-start' }}>
              <CheckCircle2 size={14} /> {backupMsg}
            </div>
          )}

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-default)', margin: '0.5rem 0' }} />

          <h3 style={{ margin: 0, fontSize: '0.96rem' }}>
            Clearable Sample Grade 2 / Grade 3 Classroom
          </h3>
          <p className="page-subtitle" style={{ margin: 0 }}>
            Preview timetables, station rotations, guided reading logs, relief packs, and
            EN/AF/Dual parent notices with 32 fictional SA learners — then wipe cleanly anytime.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            {!sampleActive ? (
              <>
                <button
                  type="button"
                  className="action-btn"
                  onClick={async () => {
                    await dataProvider.loadSampleClassroom(2);
                    setSampleActive(true);
                    flashSaved('Loaded Sample Grade 2 Classroom (32 demo learners).');
                  }}
                >
                  Load Sample Grade 2 Classroom
                </button>
                <button
                  type="button"
                  className="action-btn"
                  onClick={async () => {
                    await dataProvider.loadSampleClassroom(3);
                    setSampleActive(true);
                    flashSaved('Loaded Sample Grade 3 Classroom (32 demo learners).');
                  }}
                >
                  Load Sample Grade 3 Classroom
                </button>
              </>
            ) : (
              <button
                type="button"
                className="action-btn action-btn--primary"
                onClick={async () => {
                  await dataProvider.clearSampleClassroom();
                  setSampleActive(false);
                  flashSaved('Sample classroom data cleared cleanly.');
                }}
              >
                Clear Sample Data
              </button>
            )}
          </div>
        </section>
      )}

      {/* Tab 3: Gemini AI Setup */}
      {activeTab === 'gemini' && (
        <form className="planner-card" onSubmit={handleSaveGemini}>
          <h2 style={{ margin: 0, fontSize: '1.02rem' }}>AI Assistant Setup</h2>
          <p className="page-subtitle" style={{ margin: 0 }}>
            Choose Google Gemini or a free OpenAI-compatible provider. Keys stay on this computer.
            Leave the key blank to keep using built-in offline South African Foundation Phase CAPS
            templates — nothing in the app is blocked.
          </p>

          <div className="wizard-form-grid">
            <div className="control-group">
              <label htmlFor="set-ai-provider" className="control-label">
                AI Provider
              </label>
              <select
                id="set-ai-provider"
                className="control-select"
                value={aiProvider}
                onChange={(e) => handleSelectProvider(e.target.value as AiProviderId)}
              >
                {AI_PROVIDER_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {AI_PROVIDER_PRESETS[id].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-group">
              <span className="control-label">Free Key</span>
              <a
                className="canva-link-btn"
                href={AI_PROVIDER_PRESETS[aiProvider].keyUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ alignSelf: 'flex-start' }}
              >
                {AI_PROVIDER_PRESETS[aiProvider].keyLinkLabel}
              </a>
            </div>

            <div className="control-group">
              <label htmlFor="set-gemini-key" className="control-label">
                API Key{AI_PROVIDER_PRESETS[aiProvider].keyRequired ? '' : ' (optional)'}
              </label>
              <input
                id="set-gemini-key"
                type="password"
                className="theme-input"
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder={
                  AI_PROVIDER_PRESETS[aiProvider].keyRequired
                    ? 'Paste your free API key'
                    : 'Not needed for local Ollama / LM Studio'
                }
                autoComplete="off"
              />
            </div>

            <div className="control-group">
              <label htmlFor="set-ai-base-url" className="control-label">
                Base URL
              </label>
              <input
                id="set-ai-base-url"
                type="text"
                className="theme-input"
                value={aiBaseUrl}
                onChange={(e) => setAiBaseUrl(e.target.value)}
                placeholder={AI_PROVIDER_PRESETS[aiProvider].baseUrl}
              />
            </div>

            <div className="control-group">
              <label htmlFor="set-ai-model" className="control-label">
                Model ID
              </label>
              <input
                id="set-ai-model"
                type="text"
                className="theme-input"
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                placeholder={AI_PROVIDER_PRESETS[aiProvider].defaultModel}
              />
              <div className="toggle-pill-row" aria-label="Quick-pick models">
                {AI_PROVIDER_PRESETS[aiProvider].quickModels.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`toggle-pill-btn ${
                      aiModel === m.id ? 'toggle-pill-btn--active' : ''
                    }`.trim()}
                    onClick={() => setAiModel(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            ⚠ Do not enter learner names, ID numbers, or medical notes in AI prompts.
          </p>

          <div className="popia-shield-banner" style={{ margin: 0 }}>
            <ShieldCheck size={18} />
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.popiaAnonymize}
                onChange={(e) => setSettings({ ...settings, popiaAnonymize: e.target.checked })}
              />
              <span>
                POPIA Shield Enabled: Automatically anonymize learner names, codes &amp; ID numbers
                before sending prompts to the selected AI provider.
              </span>
            </label>
          </div>

          {geminiTestMsg && (
            <div
              className={`status-pill ${
                geminiTestMsg.ok ? 'status-pill--on-track' : 'status-pill--attention'
              }`}
              style={{ alignSelf: 'flex-start' }}
            >
              {geminiTestMsg.text}
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button type="submit" className="action-btn action-btn--primary">
              <KeyRound size={15} /> Save AI Settings
            </button>
            <button
              type="button"
              className="action-btn"
              onClick={handleTestGemini}
              disabled={testingGemini}
            >
              {testingGemini ? 'Testing…' : 'Test Connection'}
            </button>
          </div>
        </form>
      )}

      {/* Tab 4: Canva Education / Pro */}
      {activeTab === 'canva' && (
        <section className="planner-card">
          <div className="progress-header">
            <div>
              <h2 style={{ margin: 0, fontSize: '1.02rem' }}>Canva Education / Pro</h2>
              <p className="page-subtitle" style={{ margin: 0 }}>
                Open your real Canva account in your default browser — no dummy or simulated
                sandbox connections are used.
              </p>
            </div>
            {canvaStatus?.connected ? (
              <span className="status-pill status-pill--on-track">
                <CheckCircle2 size={14} /> Connected ({canvaStatus.planTier})
              </span>
            ) : (
              <span className="count-chip">Not Connected (Local Offline Mode)</span>
            )}
          </div>

          {canvaStatus?.connected ? (
            <div
              className="inset-panel"
              style={{
                padding: '0.95rem 1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <div>
                <strong style={{ display: 'block' }}>{canvaStatus.teamName}</strong>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {canvaStatus.accountEmail} • Live OAuth Connection
                </span>
              </div>
              <button type="button" className="action-btn" onClick={handleDisconnectCanva}>
                <Unlink size={15} /> Disconnect Canva
              </button>
            </div>
          ) : (
            <div
              className="inset-panel"
              style={{
                padding: '0.95rem 1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
              }}
            >
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                Direct Canva Connect OAuth is not linked in this local offline desktop build. You
                can open your own Canva account in your browser below, or create printable A4
                worksheets, classroom wall kits, Word (.docx), PowerPoint (.pptx), and PDF files
                directly inside AletheiaTeacher with zero external accounts.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
                <a
                  href={CANVA_EXTERNAL_URLS.education}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action-btn action-btn--primary"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={15} /> Open Canva for Education ↗
                </a>
                <a
                  href={CANVA_EXTERNAL_URLS.home}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action-btn"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={15} /> Open Canva.com ↗
                </a>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Tab 5: Security & Optional Lock */}
      {activeTab === 'security' && (
        <form className="planner-card" onSubmit={handleSaveSecurity}>
          <h2 style={{ margin: 0, fontSize: '1.02rem' }}>Security &amp; Optional Screen Lock</h2>
          <p className="page-subtitle" style={{ margin: 0 }}>
            Disabled by default so teachers are never blocked by login screens on launch. Turn on
            anytime for shared classroom computers.
          </p>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.55rem',
              fontSize: '0.9rem',
              fontWeight: 600,
            }}
          >
            <input
              type="checkbox"
              checked={settings.pinLockEnabled}
              onChange={(e) => setSettings({ ...settings, pinLockEnabled: e.target.checked })}
            />
            <span>Require Local Teacher PIN on App Launch</span>
          </label>

          <div className="wizard-form-grid">
            <div className="control-group">
              <label htmlFor="set-pin" className="control-label">
                Local Teacher PIN (4–6 digits)
              </label>
              <input
                id="set-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                className="theme-input"
                value={settings.localPin}
                onChange={(e) => setSettings({ ...settings, localPin: e.target.value })}
                placeholder="1234"
              />
            </div>

            <div className="control-group">
              <label htmlFor="set-idle" className="control-label">
                Idle Auto-Lock Timeout
              </label>
              <select
                id="set-idle"
                className="control-select"
                value={settings.idleAutoLockMinutes}
                onChange={(e) =>
                  setSettings({ ...settings, idleAutoLockMinutes: Number(e.target.value) })
                }
              >
                <option value={0}>Off (Never auto-lock)</option>
                <option value={5}>After 5 minutes idle</option>
                <option value={15}>After 15 minutes idle</option>
                <option value={30}>After 30 minutes idle</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button type="submit" className="action-btn action-btn--primary">
              Save Security Settings
            </button>
            <button type="button" className="action-btn" onClick={onQuickLock}>
              <Lock size={15} /> Quick Lock Now
            </button>
          </div>
        </form>
      )}

      {/* Tab 6: App Updates (Cloudflare R2) */}
      {activeTab === 'updates' && (
        <section className="planner-card" aria-label="App Updates via Cloudflare R2">
          <div className="progress-header">
            <div>
              <h2 style={{ margin: 0, fontSize: '1.02rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <CloudDownload size={17} className="accent-primary" /> App Updates (Cloudflare R2)
              </h2>
              <p className="page-subtitle" style={{ margin: 0 }}>
                Silent background checks never block offline school PCs. Install updates only when
                you are ready.
              </p>
            </div>
            <span className="status-pill status-pill--on-track">
              {updaterState.currentVersion || APP_SEMVER} ({APP_VERSION_LABEL})
            </span>
          </div>

          <div
            className="inset-panel"
            style={{
              padding: '0.95rem 1.05rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.55rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                Status:{' '}
                <span style={{ color: 'var(--accent-primary)', textTransform: 'capitalize' }}>
                  {updaterState.status.replace('-', ' ')}
                </span>
              </span>
              {updaterState.checkedAt && (
                <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  Last checked: {updaterState.checkedAt}
                </span>
              )}
            </div>

            <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              {updaterState.message ||
                (updaterState.status === 'available'
                  ? `Version ${updaterState.availableVersion} is available to download.`
                  : updaterState.status === 'downloaded'
                    ? `Version ${updaterState.availableVersion} has finished downloading and is ready to install.`
                    : updaterState.status === 'not-available'
                      ? `You are running the latest version (${updaterState.currentVersion}).`
                      : 'Check the Cloudflare R2 release channel for new Beta releases.')}
            </div>

            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>
              Feed URL: <code>{updaterState.feedUrl || DEFAULT_R2_UPDATE_URL}</code>
            </div>

            {updaterState.status === 'progress' && typeof updaterState.percent === 'number' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.2rem' }}>
                <div
                  style={{
                    height: '8px',
                    borderRadius: '999px',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, Math.max(0, updaterState.percent))}%`,
                      height: '100%',
                      backgroundColor: 'var(--accent-primary)',
                      transition: 'width 200ms ease',
                    }}
                  />
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Downloading update… {Math.round(updaterState.percent)}%
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <button
              type="button"
              className="action-btn action-btn--primary"
              onClick={() => void handleCheckForUpdates()}
              disabled={checkingUpdate || updaterState.status === 'checking'}
            >
              <RefreshCw size={14} className={checkingUpdate ? 'spin-icon' : ''} />
              {checkingUpdate || updaterState.status === 'checking'
                ? 'Checking…'
                : 'Check for Updates'}
            </button>

            {updaterState.status === 'available' && (
              <button
                type="button"
                className="action-btn"
                onClick={() => void handleDownloadUpdate()}
                disabled={downloadingUpdate}
              >
                <CloudDownload size={14} />{' '}
                {downloadingUpdate ? 'Downloading…' : `Download v${updaterState.availableVersion}`}
              </button>
            )}

            {updaterState.status === 'downloaded' && (
              <button
                type="button"
                className="action-btn action-btn--primary"
                onClick={() => void handleInstallUpdate()}
              >
                <RotateCw size={14} /> Restart &amp; Install Update
              </button>
            )}

            <button
              type="button"
              className="action-btn"
              onClick={() => void handleCopyDiagnostics()}
              title="Copies version, OS, and AI mode (zero API keys or learner/SIAS data)"
            >
              <Copy size={14} /> {copiedDiag ? 'Copied Diagnostics!' : 'Copy Diagnostic / Version Info'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
