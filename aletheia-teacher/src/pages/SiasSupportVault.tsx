import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Download,
  FileText,
  Lock,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext';
import { dataProvider, WORKSPACE_CHANGE_EVENT } from '../services/dataProvider';
import {
  DBE_SIAS_FORM_TITLES,
  exportDbeSiasFormDocx,
  type DbeSiasFormType,
} from '../services/officeGenerator';
import type { AppSettings, Learner, SiasDraft, SiasNote } from '../types/teacher';
import '../styles/pages.css';
import '../styles/vault-drive.css';

type SnaSheetMode = 'blank' | 'anonymized-preview';

interface SiasSupportVaultProps {
  pendingDraft?: SiasDraft | null;
  onClearPendingDraft?: () => void;
}

export function SiasSupportVault({
  pendingDraft,
  onClearPendingDraft,
}: SiasSupportVaultProps = {}) {
  const { t } = useI18n();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [allLearners, setAllLearners] = useState<Learner[]>([]);
  const [siasLearners, setSiasLearners] = useState<Learner[]>([]);
  const [selectedLearnerId, setSelectedLearnerId] = useState<string>('');
  const [sheetMode, setSheetMode] = useState<SnaSheetMode>('blank');
  const [activeFormType, setActiveFormType] = useState<DbeSiasFormType>('sna1');
  const [exportingForm, setExportingForm] = useState(false);
  const [draftBannerActive, setDraftBannerActive] = useState(false);

  // New intervention note form
  const [noteStage, setNoteStage] = useState<Exclude<SiasNote['stage'], never>>('SNA1');
  const [noteCategory, setNoteCategory] = useState<SiasNote['category']>('Literacy');
  const [noteSummary, setNoteSummary] = useState('');
  const [noteIntervention, setNoteIntervention] = useState('');
  const formRef = useRef<HTMLFormElement | null>(null);

  const loadData = async (initLock = false) => {
    const [all, sias, currentSettings] = await Promise.all([
      dataProvider.getLearners(),
      dataProvider.getLearners({ siasOnly: true }),
      dataProvider.getSettings(),
    ]);
    setAllLearners(all);
    setSiasLearners(sias);
    setSettings(currentSettings);
    if (initLock) {
      setIsUnlocked(!currentSettings.pinLockEnabled);
    }
    if (!selectedLearnerId) {
      if (sias.length > 0) {
        setSelectedLearnerId(sias[0].id);
      } else if (all.length > 0) {
        setSelectedLearnerId(all[0].id);
      }
    }
  };

  useEffect(() => {
    void loadData(true);
    const onWorkspaceChange = () => {
      void loadData(false);
    };
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onWorkspaceChange);
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, onWorkspaceChange);
  }, []);

  useEffect(() => {
    if (!pendingDraft) return;
    setSelectedLearnerId(pendingDraft.learnerId);
    setNoteStage(pendingDraft.stage);
    setNoteCategory(pendingDraft.category);
    setNoteSummary(pendingDraft.summary);
    setNoteIntervention(pendingDraft.intervention);
    setSheetMode('anonymized-preview');
    setDraftBannerActive(true);
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  }, [pendingDraft]);

  const configuredPin = settings?.localPin?.trim() || '1234';
  const gradeClassLabel = settings
    ? settings.className || `Grade ${settings.grade}`
    : 'Grade 2';
  const termLabel = settings ? `Term ${settings.term}` : 'Term 1';

  const handleUnlockSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pinInput.trim() === configuredPin) {
      setIsUnlocked(true);
      setPinInput('');
      setPinError('');
    } else {
      setPinError('Incorrect PIN. Check or update your PIN under Settings -> Security & Lock.');
    }
  };

  const handleAddNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedLearnerId || !noteSummary.trim() || !noteIntervention.trim()) {
      return;
    }

    await dataProvider.addSiasNote(selectedLearnerId, {
      date: new Date().toISOString().slice(0, 10),
      stage: noteStage,
      category: noteCategory,
      summary: noteSummary.trim(),
      intervention: noteIntervention.trim(),
    });

    setNoteSummary('');
    setNoteIntervention('');
    setDraftBannerActive(false);
    onClearPendingDraft?.();
    await loadData(false);
  };

  const previewLearner =
    allLearners.find((l) => l.id === selectedLearnerId) ??
    siasLearners[0] ??
    null;

  const handleExportSiasDocx = async () => {
    if (!settings) return;
    setExportingForm(true);
    try {
      await exportDbeSiasFormDocx({
        formType: activeFormType,
        learner: sheetMode === 'blank' ? null : previewLearner,
        settings,
        anonymizedOnly: true,
        draftSummary: sheetMode === 'blank' ? '' : noteSummary,
        draftIntervention: sheetMode === 'blank' ? '' : noteIntervention,
      });
    } finally {
      setExportingForm(false);
    }
  };

  if (!isUnlocked) {
    return (
      <div className="page-stack">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">{t('sias.title')}</h1>
            <p className="page-subtitle">
              POPIA-protected learner intervention records &amp; SNA 1 / SNA 2 support templates.
            </p>
          </div>
          <span className="status-pill status-pill--on-track">
            <ShieldCheck size={14} /> POPIA Vault Locked
          </span>
        </div>

        <section className="vault-lock-card" aria-label="SIAS Vault PIN unlock">
          <div className="vault-lock-icon" aria-hidden="true">
            <Lock size={24} />
          </div>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Enter Teacher Vault PIN</h2>
          <p className="page-subtitle" style={{ margin: 0 }}>
            Learner SIAS records are PIN-protected on shared classroom devices. Enter your configured
            PIN (managed under Settings → Security &amp; Lock).
          </p>

          <form className="vault-pin-form" onSubmit={handleUnlockSubmit}>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              className="theme-input vault-pin-input"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError('');
              }}
              placeholder="••••"
              aria-label="Enter 4-digit vault PIN"
            />
            <button type="submit" className="action-btn action-btn--primary">
              <Unlock size={15} /> Unlock
            </button>
          </form>

          {pinError && <p className="vault-pin-error">{pinError}</p>}
        </section>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">{t('sias.title')}</h1>
          <p className="page-subtitle">
            {gradeClassLabel} • {termLabel} • {siasLearners.length} learner
            {siasLearners.length === 1 ? '' : 's'} with active SNA 1 / SNA 2 / SBST support logs
          </p>
        </div>

        <button
          type="button"
          className="action-btn"
          onClick={() => setIsUnlocked(false)}
        >
          <Lock size={15} /> Lock Vault
        </button>
      </div>

      <div className="sias-layout-grid">
        {/* Left: Learner Intervention Logs + Quick Entry */}
        <section className="sias-card" aria-label="Learner SIAS intervention log">
          <div className="progress-header">
            <h2 style={{ margin: 0, fontSize: '1rem' }}>Learner Intervention Log Entries</h2>
            <span className="count-chip">{siasLearners.length} Active Profiles</span>
          </div>

          <div className="sias-learner-list">
            {siasLearners.length === 0 ? (
              <div className="sias-note-item" style={{ textAlign: 'center', padding: '1rem' }}>
                <strong>No active SIAS support logs yet.</strong>
                <div style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  {allLearners.length === 0
                    ? 'Add learners in Class List first, then record SNA 1 / SNA 2 / SBST observations below.'
                    : 'Use the form below to record an SNA 1, SNA 2, or SBST intervention entry.'}
                </div>
              </div>
            ) : null}
            {siasLearners.map((learner) => (
              <article key={learner.id} className="sias-learner-block">
                <div className="sias-learner-head">
                  <div>
                    <strong>
                      {learner.firstName} {learner.lastName}
                    </strong>{' '}
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      ({learner.anonymizedCode} • {learner.abilityGroup})
                    </span>
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span className="status-pill status-pill--attention">{learner.siasStage}</span>
                    <button
                      type="button"
                      className="filter-tab-btn"
                      onClick={() => {
                        setSelectedLearnerId(learner.id);
                        setSheetMode('anonymized-preview');
                      }}
                    >
                      Preview SNA
                    </button>
                  </div>
                </div>

                {learner.siasNotes.map((note) => (
                  <div key={note.id} className="sias-note-item">
                    <div className="sias-note-meta">
                      <span>
                        {note.stage} • {note.category}
                      </span>
                      <span>
                        {note.date}
                        {note.followUpDate ? ` • Follow-up: ${note.followUpDate}` : ''}
                      </span>
                    </div>
                    <div>
                      <strong>Observation:</strong> {note.summary}
                    </div>
                    <div style={{ color: 'var(--text-secondary)' }}>
                      <strong>Intervention:</strong> {note.intervention}
                    </div>
                  </div>
                ))}
              </article>
            ))}
          </div>

          <form
            ref={formRef}
            className={`sias-add-form ${draftBannerActive ? 'sias-add-form--draft' : ''}`.trim()}
            onSubmit={handleAddNote}
          >
            {draftBannerActive && (
              <div className="sias-draft-banner" role="status">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Sparkles size={14} className="accent-warm" />
                  <strong>Pre-filled SNA 1 Draft from Assessment Hub</strong> — review details and
                  click Save.
                </span>
                <button
                  type="button"
                  className="drawer-close-btn"
                  aria-label="Dismiss draft notice"
                  onClick={() => {
                    setDraftBannerActive(false);
                    onClearPendingDraft?.();
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <div
              style={{
                fontSize: '0.84rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <PlusCircle size={15} className="accent-primary" /> Log New SIAS Intervention
            </div>

            <div className="sias-form-row">
              <select
                className="control-select"
                aria-label="Select learner for SIAS note"
                value={selectedLearnerId}
                onChange={(e) => setSelectedLearnerId(e.target.value)}
                disabled={allLearners.length === 0}
              >
                {allLearners.length === 0 ? (
                  <option value="">No learners added yet (add in Class List)</option>
                ) : (
                  allLearners.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.firstName} {l.lastName} ({l.anonymizedCode})
                    </option>
                  ))
                )}
              </select>

              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <select
                  className="control-select"
                  aria-label="SIAS stage"
                  value={noteStage}
                  onChange={(e) => setNoteStage(e.target.value as SiasNote['stage'])}
                >
                  <option value="SNA1">SNA1</option>
                  <option value="SNA2">SNA2</option>
                  <option value="SBST">SBST</option>
                </select>
                <select
                  className="control-select"
                  aria-label="Intervention category"
                  value={noteCategory}
                  onChange={(e) => setNoteCategory(e.target.value as SiasNote['category'])}
                >
                  <option value="Literacy">Literacy</option>
                  <option value="Numeracy">Numeracy</option>
                  <option value="Speech & Language">Speech &amp; Language</option>
                  <option value="Vision / Hearing">Vision / Hearing</option>
                  <option value="Socio-Emotional">Socio-Emotional</option>
                  <option value="Motor Skills">Motor Skills</option>
                </select>
              </div>
            </div>

            <textarea
              rows={2}
              className="theme-input"
              value={noteSummary}
              onChange={(e) => setNoteSummary(e.target.value)}
              placeholder="Classroom observation summary…"
              aria-label="Observation summary"
              style={{ fontFamily: 'inherit', resize: 'vertical' }}
            />
            <textarea
              rows={2}
              className="theme-input"
              value={noteIntervention}
              onChange={(e) => setNoteIntervention(e.target.value)}
              placeholder="Classroom accommodation / teacher intervention…"
              aria-label="Intervention action"
              style={{ fontFamily: 'inherit', resize: 'vertical' }}
            />
            <div>
              <button
                type="submit"
                className="action-btn action-btn--primary"
                disabled={!noteSummary.trim() || !noteIntervention.trim()}
              >
                Save Intervention Entry
              </button>
            </div>
          </form>
        </section>

        {/* Right: Official DBE SIAS Forms (Learner Profile, SNA 1, SNA 2, SBST Referral / ISP) */}
        <section className="sias-card" aria-label="Official DBE SIAS Forms">
          <div className="progress-header">
            <h2
              style={{
                margin: 0,
                fontSize: '1rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <FileText size={16} className="accent-primary" /> Official DBE SIAS Forms
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
              <div className="filter-tabs">
                <button
                  type="button"
                  className={`filter-tab-btn ${
                    sheetMode === 'blank' ? 'filter-tab-btn--active' : ''
                  }`.trim()}
                  onClick={() => setSheetMode('blank')}
                >
                  Blank Form
                </button>
                <button
                  type="button"
                  className={`filter-tab-btn ${
                    sheetMode === 'anonymized-preview' ? 'filter-tab-btn--active' : ''
                  }`.trim()}
                  onClick={() => setSheetMode('anonymized-preview')}
                >
                  Anonymized Preview
                </button>
              </div>
              <button
                type="button"
                className="action-btn action-btn--primary"
                onClick={() => void handleExportSiasDocx()}
                disabled={exportingForm}
              >
                <Download size={14} /> {exportingForm ? 'Exporting…' : 'Export .docx'}
              </button>
            </div>
          </div>

          <div className="filter-tabs" role="tablist" aria-label="Select DBE SIAS form" style={{ flexWrap: 'wrap' }}>
            {(
              [
                ['learner-profile', 'Learner Profile'],
                ['sna1', 'SNA 1'],
                ['sna2', 'SNA 2'],
                ['sbst-isp', 'SBST Referral / ISP'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeFormType === id}
                className={`filter-tab-btn ${
                  activeFormType === id ? 'filter-tab-btn--active' : ''
                }`.trim()}
                onClick={() => setActiveFormType(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="sna-sheet">
            <div className="sna-sheet-banner">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <ShieldCheck size={16} /> {DBE_SIAS_FORM_TITLES[activeFormType]}
              </span>
              <span>Local PC Vault</span>
            </div>

            <div className="sna-field-grid">
              <div className="sna-field-box">
                <span className="sna-field-label">Anonymized Reference</span>
                <span className="sna-field-value">
                  {sheetMode === 'blank'
                    ? '______________________'
                    : previewLearner?.anonymizedCode ?? 'L-2B-00'}
                </span>
              </div>
              <div className="sna-field-box">
                <span className="sna-field-label">Grade / Class / Term</span>
                <span className="sna-field-value">
                  {gradeClassLabel} • {termLabel}
                </span>
              </div>
              <div className="sna-field-box">
                <span className="sna-field-label">SIAS Stage</span>
                <span className="sna-field-value">
                  {sheetMode === 'blank'
                    ? '☐ SNA 1   ☐ SNA 2   ☐ SBST'
                    : previewLearner?.siasStage ?? 'SNA1'}
                </span>
              </div>
              <div className="sna-field-box">
                <span className="sna-field-label">Support Domain</span>
                <span className="sna-field-value">
                  {sheetMode === 'blank'
                    ? 'Literacy / Numeracy / Sensory'
                    : previewLearner?.siasNotes[0]?.category ?? 'General Support'}
                </span>
              </div>
            </div>

            <div className="sna-field-box">
              <span className="sna-field-label">
                SNA 1 — Areas of Concern &amp; Strengths (Teacher Observation)
              </span>
              <span className="sna-field-value" style={{ fontWeight: 400 }}>
                {sheetMode === 'blank'
                  ? 'Document observable classroom barriers and learner strengths without including personal identifiers.'
                  : noteSummary.trim() ||
                    previewLearner?.siasNotes[0]?.summary ||
                    'No notes recorded.'}
              </span>
            </div>

            <div className="sna-field-box">
              <span className="sna-field-label">
                SNA 1 / SNA 2 — Classroom Curriculum Differentiation &amp; SBST Action
              </span>
              <span className="sna-field-value" style={{ fontWeight: 400 }}>
                {sheetMode === 'blank'
                  ? 'Record concrete apparatus, seating adjustments, DBE workbook scaffolding, and parent consultation dates.'
                  : noteIntervention.trim() ||
                    previewLearner?.siasNotes[0]?.intervention ||
                    'No intervention recorded.'}
              </span>
            </div>

            <div className="sna-field-box">
              <span className="sna-field-label">POPIA Compliance &amp; Storage Rule</span>
              <span className="sna-field-value" style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>
                Only blank forms are synced to Google Drive folder{' '}
                <strong>04 Support &amp; Admin Forms (Blank Only)</strong>. Completed learner-named
                records remain strictly local and PIN-locked.
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
