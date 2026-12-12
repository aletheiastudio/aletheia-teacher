import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Grid2x2,
  Link2,
  Palette,
  PenLine,
  Printer,
  Sparkles,
  Unlink,
  Wand2,
} from 'lucide-react';
import { dataProvider } from '../services/dataProvider';
import {
  canvaService,
  type CanvaAutofillJob,
  type CanvaBrandTemplate,
  type CanvaConnectionStatus,
  type CanvaPlanTier,
} from '../services/canvaService';
import type { AbilityGroup } from '../types/teacher';
import '../styles/pages.css';
import '../styles/studio-assessment.css';

type StudioTab = 'offline-a4' | 'canva-studio';
type PrintFormat = 'handwriting-strip' | 'flashcards' | 'worksheet';
type MathsDrillId = 'sa-coins' | 'skip-counting' | 'number-bonds' | 'none';

const ALL_GROUPS: AbilityGroup[] = ['Lions', 'Zebras', 'Springboks'];

const MATHS_DRILLS: Record<MathsDrillId, { label: string; items: string[] }> = {
  'sa-coins': {
    label: 'South African Coins (10c–R5)',
    items: [
      'R2 + R1 + R1 = R ____',
      'R5 + R2 + R1 = R ____',
      '50c + 20c + 10c = ____c',
      '20c + 20c + 10c = ____c',
      'R5 + R5 = R ____',
      'Draw coins to make R7: ______________',
    ],
  },
  'skip-counting': {
    label: 'Skip Counting in 2s & 5s (0–50)',
    items: [
      'Count in 2s: 12, 14, ___, ___, 20, ___',
      'Count in 2s: 34, 36, ___, ___, 42, ___',
      'Count in 5s: 5, 10, ___, ___, 25, ___',
      'Count in 5s: 30, 35, ___, ___, 50',
      'Backwards in 2s: 20, 18, ___, ___, 12',
      'Backwards in 5s: 45, 40, ___, ___, 25',
    ],
  },
  'number-bonds': {
    label: 'Number Bonds to 20 & Place Value (0–50)',
    items: [
      '12 + ___ = 20',
      '15 + ___ = 20',
      '20 − 7 = ___',
      '34 = ___ tens + ___ units',
      '48 = ___ tens + ___ units',
      '1 more than 39 is ___',
    ],
  },
  none: {
    label: 'None (Phonics & Sight Words Only)',
    items: [],
  },
};

function parseWordList(raw: string): string[] {
  return raw
    .split(/[,\n]+/)
    .map((word) => word.trim())
    .filter(Boolean);
}

export function PrintStudio() {
  const [activeTab, setActiveTab] = useState<StudioTab>('offline-a4');

  // Offline CAPS print studio controls
  const [phonicsInput, setPhonicsInput] = useState(
    'ship, shop, shell, shed, fish, dish, wish, brush',
  );
  const [sightWordsInput, setSightWordsInput] = useState(
    'she, should, show, was, they, with, have, said',
  );
  const [mathsDrill, setMathsDrill] = useState<MathsDrillId>('sa-coins');
  const [selectedGroups, setSelectedGroups] = useState<AbilityGroup[]>([
    'Lions',
    'Zebras',
    'Springboks',
  ]);
  const [format, setFormat] = useState<PrintFormat>('worksheet');
  const [themeTitle, setThemeTitle] = useState('Everyone is Special & Healthy Habits');

  // Canva Pro / Education integration state
  const [canvaStatus, setCanvaStatus] = useState<CanvaConnectionStatus | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<CanvaPlanTier>('Canva for Education');
  const [connectingCanva, setConnectingCanva] = useState(false);
  const [templates, setTemplates] = useState<CanvaBrandTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('bt-grade2-phonics-cards');
  const [autofilling, setAutofilling] = useState(false);
  const [autofillJob, setAutofillJob] = useState<CanvaAutofillJob | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      dataProvider.getCapsWeekPlan(),
      canvaService.getConnectionStatus(),
      canvaService.listBrandTemplates(),
    ]).then(([plan, status, brandTemplates]) => {
      if (!active) return;
      if (plan.subjects.homeLanguage.phonicsFocus?.length) {
        setPhonicsInput(plan.subjects.homeLanguage.phonicsFocus.join(', '));
      }
      if (plan.subjects.homeLanguage.sightWords?.length) {
        setSightWordsInput(plan.subjects.homeLanguage.sightWords.join(', '));
      }
      setThemeTitle(plan.lifeSkillsTheme);
      setCanvaStatus(status);
      setTemplates(brandTemplates);
      if (brandTemplates.length > 0) {
        setSelectedTemplateId(brandTemplates[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const phonicsWords = useMemo(() => parseWordList(phonicsInput), [phonicsInput]);
  const sightWords = useMemo(() => parseWordList(sightWordsInput), [sightWordsInput]);
  const activeDrill = MATHS_DRILLS[mathsDrill];
  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) ?? templates[0] ?? null,
    [templates, selectedTemplateId],
  );

  const toggleGroup = (group: AbilityGroup) => {
    setSelectedGroups((prev) => {
      if (prev.includes(group)) {
        return prev.length > 1 ? prev.filter((g) => g !== group) : prev;
      }
      return [...prev, group];
    });
  };

  const handleConnectCanva = async () => {
    setConnectingCanva(true);
    const updated = await canvaService.connectAccount(selectedPlan);
    setCanvaStatus(updated);
    setConnectingCanva(false);
  };

  const handleDisconnectCanva = async () => {
    const updated = await canvaService.disconnectAccount();
    setCanvaStatus(updated);
    setAutofillJob(null);
  };

  const handleAutofillInCanva = async () => {
    if (!selectedTemplate) return;
    setAutofilling(true);
    const job = await canvaService.runAutofillJob({
      templateId: selectedTemplate.id,
      weekLabel: 'Grade 2B • Term 1 Week 4',
      themeTitle,
      abilityGroups: selectedGroups,
      phonicsWords,
      sightWords,
      mathsDrillTitle: activeDrill.label,
      mathsItems: activeDrill.items,
    });
    setAutofillJob(job);
    setAutofilling(false);
  };

  const groupsLabel = selectedGroups.join(' • ');

  // Map selected Canva template category to preview layout when in Canva mode
  const effectivePreviewFormat: PrintFormat = useMemo(() => {
    if (activeTab === 'offline-a4') return format;
    if (!selectedTemplate) return 'worksheet';
    if (selectedTemplate.category === 'Phonics') return 'flashcards';
    if (selectedTemplate.category === 'Handwriting') return 'handwriting-strip';
    return 'worksheet';
  }, [activeTab, format, selectedTemplate]);

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Print Studio</h1>
          <p className="page-subtitle">
            Generate offline A4 CAPS packs or autofill school Brand Templates via Canva Pro / Canva
            for Education.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem' }}>
          <div className="studio-mode-tabs" role="tablist" aria-label="Print Studio mode">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'offline-a4'}
              className={`studio-mode-tab ${
                activeTab === 'offline-a4' ? 'studio-mode-tab--active' : ''
              }`.trim()}
              onClick={() => setActiveTab('offline-a4')}
            >
              <Printer size={15} /> Offline A4 Studio
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'canva-studio'}
              className={`studio-mode-tab ${
                activeTab === 'canva-studio' ? 'studio-mode-tab--active' : ''
              }`.trim()}
              onClick={() => setActiveTab('canva-studio')}
            >
              <Palette size={15} /> Canva Template Studio
            </button>
          </div>

          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={() => window.print()}
          >
            <Printer size={16} /> Print / Save PDF
          </button>
        </div>
      </div>

      <div className="print-studio-grid">
        {/* Left Controls Panel */}
        <section className="print-controls-panel" aria-label="Print Studio controls">
          {activeTab === 'offline-a4' ? (
            <>
              <div className="control-group">
                <span className="control-label">Print Format</span>
                <div className="format-radio-grid" role="radiogroup" aria-label="Select print format">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={format === 'worksheet'}
                    className={`format-radio-btn ${
                      format === 'worksheet' ? 'format-radio-btn--active' : ''
                    }`.trim()}
                    onClick={() => setFormat('worksheet')}
                  >
                    <FileText size={16} />
                    <span>Worksheet</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={format === 'handwriting-strip'}
                    className={`format-radio-btn ${
                      format === 'handwriting-strip' ? 'format-radio-btn--active' : ''
                    }`.trim()}
                    onClick={() => setFormat('handwriting-strip')}
                  >
                    <PenLine size={16} />
                    <span>Handwriting Strip</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={format === 'flashcards'}
                    className={`format-radio-btn ${
                      format === 'flashcards' ? 'format-radio-btn--active' : ''
                    }`.trim()}
                    onClick={() => setFormat('flashcards')}
                  >
                    <Grid2x2 size={16} />
                    <span>Flashcards</span>
                  </button>
                </div>
              </div>

              <div className="control-group">
                <span className="control-label">Ability Groups Included</span>
                <div className="toggle-pill-row">
                  {ALL_GROUPS.map((group) => {
                    const active = selectedGroups.includes(group);
                    return (
                      <button
                        key={group}
                        type="button"
                        aria-pressed={active}
                        className={`toggle-pill-btn ${
                          active ? 'toggle-pill-btn--active' : ''
                        }`.trim()}
                        onClick={() => toggleGroup(group)}
                      >
                        {group}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="control-group">
                <label htmlFor="phonics-words-input" className="control-label">
                  Weekly Phonics Words (sh- / -sh)
                </label>
                <textarea
                  id="phonics-words-input"
                  className="control-textarea"
                  rows={3}
                  value={phonicsInput}
                  onChange={(e) => setPhonicsInput(e.target.value)}
                  placeholder="Comma-separated phonics words..."
                />
              </div>

              <div className="control-group">
                <label htmlFor="sight-words-input" className="control-label">
                  Weekly Sight Words
                </label>
                <textarea
                  id="sight-words-input"
                  className="control-textarea"
                  rows={3}
                  value={sightWordsInput}
                  onChange={(e) => setSightWordsInput(e.target.value)}
                  placeholder="Comma-separated sight words..."
                />
              </div>

              <div className="control-group">
                <label htmlFor="maths-drill-select" className="control-label">
                  Maths Coin / Number Drill
                </label>
                <select
                  id="maths-drill-select"
                  className="control-select"
                  value={mathsDrill}
                  onChange={(e) => setMathsDrill(e.target.value as MathsDrillId)}
                >
                  {Object.entries(MATHS_DRILLS).map(([id, drill]) => (
                    <option key={id} value={id}>
                      {drill.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className="action-btn action-btn--primary"
                style={{ justifyContent: 'center', marginTop: '0.25rem' }}
                onClick={() => window.print()}
              >
                <Printer size={16} /> Print / Save PDF (A4)
              </button>
            </>
          ) : (
            <>
              {/* Canva OAuth Connection Card */}
              <div className="canva-connect-card">
                <div className="canva-connect-head">
                  <span className="control-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Palette size={14} className="accent-primary" /> Canva Connection
                  </span>
                  {canvaStatus?.connected ? (
                    <span className="status-pill status-pill--on-track">
                      <CheckCircle2 size={13} /> {canvaStatus.planTier}
                    </span>
                  ) : (
                    <span className="count-chip">Not Connected</span>
                  )}
                </div>

                {canvaStatus?.connected ? (
                  <>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      <strong style={{ color: 'var(--text-primary)', display: 'block' }}>
                        {canvaStatus.teamName}
                      </strong>
                      {canvaStatus.accountEmail} • Connected {canvaStatus.connectedAt}
                    </div>
                    <button
                      type="button"
                      className="action-btn"
                      onClick={handleDisconnectCanva}
                    >
                      <Unlink size={14} /> Disconnect Canva
                    </button>
                  </>
                ) : (
                  <>
                    <select
                      className="control-select"
                      aria-label="Choose Canva plan tier"
                      value={selectedPlan}
                      onChange={(e) => setSelectedPlan(e.target.value as CanvaPlanTier)}
                    >
                      <option value="Canva for Education">Canva for Education (Verified School)</option>
                      <option value="Canva Pro">Canva Pro (Teacher Account)</option>
                    </select>
                    <button
                      type="button"
                      className="action-btn action-btn--primary"
                      style={{ justifyContent: 'center' }}
                      onClick={handleConnectCanva}
                      disabled={connectingCanva}
                    >
                      <Link2 size={15} />{' '}
                      {connectingCanva ? 'Connecting…' : `Connect ${selectedPlan}`}
                    </button>
                  </>
                )}
              </div>

              {/* Brand Templates Selector */}
              <div className="control-group">
                <span className="control-label">Tagged School Brand Templates</span>
                <div className="canva-template-list">
                  {templates.map((tpl) => {
                    const selected = tpl.id === selectedTemplateId;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        className={`canva-template-card ${
                          selected ? 'canva-template-card--selected' : ''
                        }`.trim()}
                        onClick={() => {
                          setSelectedTemplateId(tpl.id);
                          setAutofillJob(null);
                        }}
                      >
                        <div className="canva-template-title">
                          <span>{tpl.title}</span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)' }}>
                            {tpl.pageSize}
                          </span>
                        </div>
                        <span className="canva-template-desc">{tpl.description}</span>
                        <div className="canva-tag-row">
                          {tpl.tags.map((tag) => (
                            <span key={tag} className="canva-tag">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                className="action-btn action-btn--primary"
                style={{ justifyContent: 'center' }}
                onClick={handleAutofillInCanva}
                disabled={!canvaStatus?.connected || autofilling}
                title={
                  canvaStatus?.connected
                    ? 'Inject this week’s CAPS phonics, sight words, and Maths drill into Canva'
                    : 'Connect your Canva account first'
                }
              >
                <Wand2 size={15} />
                {autofilling ? 'Running Canva Autofill…' : 'Autofill in Canva'}
              </button>
            </>
          )}
        </section>

        {/* Right Live A4 Preview */}
        <section className="a4-preview-stage" aria-label="Live A4 page preview">
          <div className="a4-stage-bar">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <Sparkles size={14} className="accent-primary" />
              {activeTab === 'canva-studio' && autofillJob
                ? `Canva Autofill Result • ${autofillJob.exportFileName}`
                : activeTab === 'canva-studio' && selectedTemplate
                  ? `Canva Brand Template Preview • ${selectedTemplate.title}`
                  : 'Live A4 Preview (210 × 297 mm)'}
            </span>
            <span>Groups: {groupsLabel}</span>
          </div>

          {activeTab === 'canva-studio' && autofillJob && (
            <div className="canva-job-banner" role="status">
              <div style={{ fontSize: '0.82rem' }}>
                <strong style={{ display: 'block', color: 'var(--accent-success)' }}>
                  Autofill Completed ({autofillJob.designId}) • {autofillJob.createdAt}
                </strong>
                <span style={{ color: 'var(--text-secondary)' }}>{autofillJob.summary}</span>
              </div>
              <div className="canva-job-actions">
                <button
                  type="button"
                  className="action-btn action-btn--primary"
                  onClick={() => canvaService.downloadExportPdf(autofillJob)}
                >
                  <Download size={14} /> Download A4 PDF
                </button>
                <a
                  href={autofillJob.editUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="canva-link-btn"
                >
                  <ExternalLink size={14} /> Open &amp; Customize in Canva
                </a>
              </div>
            </div>
          )}

          <div className="a4-sheet">
            <div className="a4-header">
              <div>
                <h2>
                  {activeTab === 'canva-studio' && selectedTemplate
                    ? selectedTemplate.title
                    : `Grade 2B • Term 1 Week 4 ${
                        effectivePreviewFormat === 'handwriting-strip'
                          ? 'Handwriting Strip'
                          : effectivePreviewFormat === 'flashcards'
                            ? 'Phonics & Sight Word Flashcards'
                            : 'CAPS Practice Worksheet'
                      }`}
                </h2>
                <p>
                  Theme: {themeTitle} • Groups: {groupsLabel}
                </p>
              </div>
              <span className="count-chip">
                {activeTab === 'canva-studio' ? 'Canva Brand Template' : 'CAPS Aligned'}
              </span>
            </div>

            {effectivePreviewFormat !== 'flashcards' && (
              <div className="a4-learner-fields">
                <div className="a4-field-line">Name:</div>
                <div className="a4-field-line">Date:</div>
                <div className="a4-field-line">Group: {selectedGroups[0]}</div>
              </div>
            )}

            {effectivePreviewFormat === 'handwriting-strip' && (
              <div className="handwriting-strip-list">
                {phonicsWords.slice(0, 6).map((word) => (
                  <div key={word} className="handwriting-strip-row">
                    <span className="handwriting-guide-word">{word}</span>
                    <div className="handwriting-lines" aria-hidden="true">
                      <div className="hw-line-solid" />
                      <div className="hw-line-dashed" />
                      <div className="hw-line-solid" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {effectivePreviewFormat === 'flashcards' && (
              <div className="flashcards-grid">
                {phonicsWords.slice(0, 6).map((word) => (
                  <div key={`p-${word}`} className="flashcard-tile">
                    <span className="flashcard-word">{word}</span>
                    <span className="flashcard-tag">Phonics • sh</span>
                  </div>
                ))}
                {sightWords.slice(0, 4).map((word) => (
                  <div key={`s-${word}`} className="flashcard-tile">
                    <span className="flashcard-word">{word}</span>
                    <span className="flashcard-tag">Sight Word</span>
                  </div>
                ))}
              </div>
            )}

            {effectivePreviewFormat === 'worksheet' && (
              <>
                <div className="a4-section">
                  <h3 className="a4-section-title">
                    <span>1. Phonics: Circle &amp; Write the sh- / -sh Words</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      DBE HL pp. 18–21
                    </span>
                  </h3>
                  <div className="word-pill-list">
                    {phonicsWords.map((word) => (
                      <span key={word} className="word-pill word-pill--primary">
                        {word}
                      </span>
                    ))}
                  </div>
                  <div className="handwriting-lines" aria-hidden="true">
                    <div className="hw-line-solid" />
                    <div className="hw-line-dashed" />
                    <div className="hw-line-solid" />
                  </div>
                </div>

                <div className="a4-section">
                  <h3 className="a4-section-title">
                    <span>2. Sight Words: Read Aloud &amp; Tick</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      Group Guided Reading
                    </span>
                  </h3>
                  <div className="word-pill-list">
                    {sightWords.map((word) => (
                      <span key={word} className="word-pill">
                        ☐ {word}
                      </span>
                    ))}
                  </div>
                </div>

                {activeDrill.items.length > 0 && (
                  <div className="a4-section">
                    <h3 className="a4-section-title">
                      <span>3. Mathematics: {activeDrill.label}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        DBE Maths pp. 16–21
                      </span>
                    </h3>
                    <div className="drill-grid">
                      {activeDrill.items.map((item) => (
                        <div key={item} className="drill-item">
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="a4-footer">
              <span>
                {activeTab === 'canva-studio'
                  ? 'AletheiaTeacher × Canva Brand Template Autofill'
                  : 'AletheiaTeacher • Foundation Phase Print Studio'}
              </span>
              <span>Grade 2B • Term 1 Week 4 • POPIA Safe (No Learner Names)</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
