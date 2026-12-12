import { useEffect, useState, type FormEvent } from 'react';
import {
  FileText,
  Lock,
  PlusCircle,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { dataProvider } from '../services/dataProvider';
import type { Learner, SiasNote } from '../types/teacher';
import '../styles/pages.css';
import '../styles/vault-drive.css';

const DEMO_PIN = '1234';

type SnaSheetMode = 'blank' | 'anonymized-preview';

export function SiasSupportVault() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [allLearners, setAllLearners] = useState<Learner[]>([]);
  const [siasLearners, setSiasLearners] = useState<Learner[]>([]);
  const [selectedLearnerId, setSelectedLearnerId] = useState<string>('');
  const [sheetMode, setSheetMode] = useState<SnaSheetMode>('blank');

  // New intervention note form
  const [noteStage, setNoteStage] = useState<Exclude<SiasNote['stage'], never>>('SNA1');
  const [noteCategory, setNoteCategory] = useState<SiasNote['category']>('Literacy');
  const [noteSummary, setNoteSummary] = useState('');
  const [noteIntervention, setNoteIntervention] = useState('');

  const loadLearners = async () => {
    const [all, sias] = await Promise.all([
      dataProvider.getLearners(),
      dataProvider.getLearners({ siasOnly: true }),
    ]);
    setAllLearners(all);
    setSiasLearners(sias);
    if (!selectedLearnerId && sias.length > 0) {
      setSelectedLearnerId(sias[0].id);
    }
  };

  useEffect(() => {
    void loadLearners();
  }, []);

  const handleUnlockSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pinInput.trim() === DEMO_PIN) {
      setIsUnlocked(true);
      setPinInput('');
      setPinError('');
    } else {
      setPinError('Incorrect PIN. Use demo PIN 1234.');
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
    await loadLearners();
  };

  const previewLearner =
    siasLearners.find((l) => l.id === selectedLearnerId) ?? siasLearners[0] ?? null;

  if (!isUnlocked) {
    return (
      <div className="page-stack">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">SIAS Support Vault</h1>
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
            Learner SIAS records are PIN-protected on shared classroom devices. Demo prototype PIN:{' '}
            <strong>1234</strong>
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
          <h1 className="page-title">SIAS Support Vault</h1>
          <p className="page-subtitle">
            Grade 2B • {siasLearners.length} learners with active SNA 1 / SNA 2 / SBST support logs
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

          <form className="sias-add-form" onSubmit={handleAddNote}>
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
              >
                {allLearners.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.firstName} {l.lastName} ({l.anonymizedCode})
                  </option>
                ))}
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

            <input
              type="text"
              className="theme-input"
              value={noteSummary}
              onChange={(e) => setNoteSummary(e.target.value)}
              placeholder="Classroom observation summary…"
              aria-label="Observation summary"
            />
            <input
              type="text"
              className="theme-input"
              value={noteIntervention}
              onChange={(e) => setNoteIntervention(e.target.value)}
              placeholder="Classroom accommodation / teacher intervention…"
              aria-label="Intervention action"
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

        {/* Right: Blank / Preview SNA 1 / SNA 2 POPIA-safe Summary Sheet */}
        <section className="sias-card" aria-label="SNA 1 and SNA 2 POPIA-safe summary sheet">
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
              <FileText size={16} className="accent-primary" /> SNA 1 / SNA 2 Summary Sheet
            </h2>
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
          </div>

          <div className="sna-sheet">
            <div className="sna-sheet-banner">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <ShieldCheck size={16} /> POPIA-Safe Sheet • No Learner Names or ID Numbers
              </span>
              <span>DBE SIAS Policy</span>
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
                <span className="sna-field-value">Grade 2B • Term 1 Week 4</span>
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
                  : previewLearner?.siasNotes[0]?.summary ?? 'No notes recorded.'}
              </span>
            </div>

            <div className="sna-field-box">
              <span className="sna-field-label">
                SNA 1 / SNA 2 — Classroom Curriculum Differentiation &amp; SBST Action
              </span>
              <span className="sna-field-value" style={{ fontWeight: 400 }}>
                {sheetMode === 'blank'
                  ? 'Record concrete apparatus, seating adjustments, DBE workbook scaffolding, and parent consultation dates.'
                  : previewLearner?.siasNotes[0]?.intervention ?? 'No intervention recorded.'}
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
