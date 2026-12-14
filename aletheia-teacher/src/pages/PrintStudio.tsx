import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileDown,
  FileText,
  Grid2x2,
  Info,
  Palette,
  PenLine,
  Printer,
  Settings,
  Sparkles,
} from 'lucide-react';
import { getGradeCapsBundle } from '../data/capsCurriculum';
import { useI18n } from '../i18n/LanguageContext';
import {
  CANVA_EXTERNAL_URLS,
  CANVA_STATUS_EVENT,
  canvaService,
  type CanvaConnectionStatus,
} from '../services/canvaService';
import { dataProvider, WORKSPACE_CHANGE_EVENT } from '../services/dataProvider';
import {
  DEFAULT_SINGLE_STOREY_FONT,
  buildClassroomWallKitContent,
  exportClassroomWallKitDocx,
  type WallKitLanguage,
  type WallKitSheetId,
} from '../services/officeGenerator';
import {
  getWindowsPrintPreviewHint,
  printCurrentView,
  saveCurrentViewAsPdf,
} from '../services/printService';
import type { AbilityGroup, FoundationGrade } from '../types/teacher';
import '../styles/pages.css';
import '../styles/studio-assessment.css';

type StudioTab = 'offline-a4' | 'wall-kit' | 'canva-studio';
type PrintFormat = 'handwriting-strip' | 'flashcards' | 'worksheet';

interface PrintStudioProps {
  onOpenSettings: () => void;
}

const ALL_GROUPS: AbilityGroup[] = ['Lions', 'Zebras', 'Springboks'];

function parseWordList(raw: string): string[] {
  return raw
    .split(/[,\n]+/)
    .map((word) => word.trim())
    .filter(Boolean);
}

export function PrintStudio({ onOpenSettings }: PrintStudioProps) {
  const { lang } = useI18n();
  const [activeTab, setActiveTab] = useState<StudioTab>('offline-a4');
  const [activeGrade, setActiveGrade] = useState<FoundationGrade>(2);
  const [activeTerm, setActiveTerm] = useState<1 | 2 | 3 | 4>(1);
  const [handwritingSpacing, setHandwritingSpacing] = useState('17mm');
  const [hlDbePages, setHlDbePages] = useState('pp. 18–23');
  const [mathsDbePages, setMathsDbePages] = useState('pp. 16–21');

  const [phonicsInput, setPhonicsInput] = useState('');
  const [sightWordsInput, setSightWordsInput] = useState('');
  const [mathsDrills, setMathsDrills] = useState<{ id: string; label: string; items: string[] }[]>(
    [],
  );
  const [selectedDrillId, setSelectedDrillId] = useState<string>('');
  const [selectedGroups, setSelectedGroups] = useState<AbilityGroup[]>([
    'Lions',
    'Zebras',
    'Springboks',
  ]);
  const [format, setFormat] = useState<PrintFormat>('worksheet');
  const [themeTitle, setThemeTitle] = useState('');

  const [canvaStatus, setCanvaStatus] = useState<CanvaConnectionStatus | null>(null);

  // Classroom Wall & Desk Kit state
  const [wallSheet, setWallSheet] = useState<WallKitSheetId>('alphabet');
  const [wallLang, setWallLang] = useState<WallKitLanguage>('dual');
  const [wallOrientation, setWallOrientation] = useState<'portrait' | 'landscape'>('landscape');
  const [wallEcoInk, setWallEcoInk] = useState(false);
  const [wallFont, setWallFont] = useState(DEFAULT_SINGLE_STOREY_FONT);
  const [exportingKit, setExportingKit] = useState(false);
  const [savingPdf, setSavingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  const loadWorkspace = async () => {
    const [settings, plan, status] = await Promise.all([
      dataProvider.getSettings(),
      dataProvider.getCapsWeekPlan(),
      canvaService.getConnectionStatus(),
    ]);

    const bundle = getGradeCapsBundle(settings.grade, settings.term, settings.className);
    setActiveGrade(settings.grade);
    setActiveTerm(settings.term);
    setWallFont(settings.schoolFontName || DEFAULT_SINGLE_STOREY_FONT);
    setHandwritingSpacing(bundle.handwritingSpacingMm);
    setHlDbePages(plan.subjects.homeLanguage.dbeWorkbookRefs[0]?.pages ?? 'Term 1');
    setMathsDbePages(plan.subjects.mathematics.dbeWorkbookRefs[0]?.pages ?? 'Term 1');
    setPhonicsInput((plan.subjects.homeLanguage.phonicsFocus ?? []).join(', '));
    setSightWordsInput((plan.subjects.homeLanguage.sightWords ?? []).join(', '));
    setThemeTitle(plan.lifeSkillsTheme);

    const drillsWithNone = [
      ...bundle.mathsDrillSamples,
      { id: 'none', label: 'None (Phonics & Sight Words Only)', items: [] },
    ];
    setMathsDrills(drillsWithNone);
    setSelectedDrillId(drillsWithNone[0]?.id ?? 'none');
    setCanvaStatus(status);
  };

  useEffect(() => {
    void loadWorkspace();
    const wsHandler = () => void loadWorkspace();
    const canvaHandler = () => {
      void canvaService.getConnectionStatus().then((s) => setCanvaStatus(s));
    };
    window.addEventListener(WORKSPACE_CHANGE_EVENT, wsHandler);
    window.addEventListener(CANVA_STATUS_EVENT, canvaHandler);
    return () => {
      window.removeEventListener(WORKSPACE_CHANGE_EVENT, wsHandler);
      window.removeEventListener(CANVA_STATUS_EVENT, canvaHandler);
    };
  }, []);

  const phonicsWords = useMemo(() => parseWordList(phonicsInput), [phonicsInput]);
  const sightWords = useMemo(() => parseWordList(sightWordsInput), [sightWordsInput]);
  const activeDrill = useMemo(
    () => mathsDrills.find((d) => d.id === selectedDrillId) ?? { id: 'none', label: 'None', items: [] },
    [mathsDrills, selectedDrillId],
  );

  const toggleGroup = (group: AbilityGroup) => {
    setSelectedGroups((prev) => {
      if (prev.includes(group)) {
        return prev.length > 1 ? prev.filter((g) => g !== group) : prev;
      }
      return [...prev, group];
    });
  };

  const isCurrentLandscape = activeTab === 'wall-kit' && wallOrientation === 'landscape';

  const handlePrint = () => {
    printCurrentView({ landscape: isCurrentLandscape });
  };

  const handleSavePdf = async () => {
    setSavingPdf(true);
    setPdfNotice(null);
    try {
      const slug =
        activeTab === 'wall-kit'
          ? `Grade${activeGrade}_WallKit_${wallSheet}`
          : `Grade${activeGrade}_Term${activeTerm}_${format}`;
      const res = await saveCurrentViewAsPdf({
        landscape: isCurrentLandscape,
        defaultFileName: `${slug}.pdf`,
      });
      if (res.ok && res.filePath) {
        setPdfNotice(`Saved PDF: ${res.filePath}`);
      } else if (!res.canceled && res.error) {
        setPdfNotice(`PDF export error: ${res.error}`);
      }
    } finally {
      setSavingPdf(false);
    }
  };

  const groupsLabel = selectedGroups.join(' • ');
  const effectivePreviewFormat: PrintFormat = format;

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Print Studio (Grade {activeGrade})</h1>
          <p className="page-subtitle">
            Generate offline A4 CAPS packs or autofill school Brand Templates via Canva.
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
              aria-selected={activeTab === 'wall-kit'}
              className={`studio-mode-tab ${
                activeTab === 'wall-kit' ? 'studio-mode-tab--active' : ''
              }`.trim()}
              onClick={() => setActiveTab('wall-kit')}
            >
              <Grid2x2 size={15} /> Classroom Wall &amp; Desk Kit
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
            onClick={() => void handleSavePdf()}
            disabled={savingPdf}
          >
            <FileDown size={15} /> {savingPdf ? 'Saving PDF…' : 'Save PDF'}
          </button>

          <button type="button" className="action-btn" onClick={handlePrint}>
            <Printer size={15} /> Print
          </button>
        </div>
      </div>

      <div className="print-hint-banner" role="note">
        <Info size={14} style={{ flexShrink: 0 }} />
        <span>
          {pdfNotice ? <strong>{pdfNotice} • </strong> : null}
          {getWindowsPrintPreviewHint(lang)}
        </span>
      </div>

      <div className="print-studio-grid">
        {/* Left Controls Panel */}
        <section className="print-controls-panel" aria-label="Print Studio controls">
          {activeTab === 'wall-kit' ? (
            <>
              <div className="control-group">
                <span className="control-label">Classroom Kit Sheet</span>
                <select
                  className="control-select"
                  value={wallSheet}
                  onChange={(e) => setWallSheet(e.target.value as WallKitSheetId)}
                  aria-label="Select Classroom Wall Kit sheet"
                >
                  <option value="alphabet">Alphabet Desk Strip (Aa–Zz)</option>
                  <option value="number-line">
                    Number Line (0–{activeGrade === 1 ? 20 : activeGrade === 2 ? 50 : 100})
                  </option>
                  <option value="days">Days of the Week Wall Cards</option>
                  <option value="months">Months of the Year Wall Cards</option>
                  <option value="weather">Morning Ring Weather Labels</option>
                  <option value="routine">Daily Classroom Routine Labels</option>
                </select>
              </div>

              <div className="control-group">
                <span className="control-label">Display Language</span>
                <select
                  className="control-select"
                  value={wallLang}
                  onChange={(e) => setWallLang(e.target.value as WallKitLanguage)}
                  aria-label="Classroom Kit language"
                >
                  <option value="en">English (EN)</option>
                  <option value="af">Afrikaans (AF)</option>
                  <option value="dual">Dual-Language (EN / AF)</option>
                </select>
              </div>

              <div className="control-group">
                <span className="control-label">Page Setup &amp; Print Mode</span>
                <div className="toggle-pill-row">
                  <button
                    type="button"
                    className={`toggle-pill-btn ${
                      wallOrientation === 'landscape' ? 'toggle-pill-btn--active' : ''
                    }`.trim()}
                    onClick={() => setWallOrientation('landscape')}
                  >
                    Landscape A4
                  </button>
                  <button
                    type="button"
                    className={`toggle-pill-btn ${
                      wallOrientation === 'portrait' ? 'toggle-pill-btn--active' : ''
                    }`.trim()}
                    onClick={() => setWallOrientation('portrait')}
                  >
                    Portrait A4
                  </button>
                </div>
                <label className="print-toggle-row" style={{ marginTop: '0.35rem' }}>
                  <input
                    type="checkbox"
                    checked={wallEcoInk}
                    onChange={(e) => setWallEcoInk(e.target.checked)}
                  />
                  <span>
                    <strong>Eco-Ink B&amp;W Copier Mode</strong>
                    <small>High-contrast black outlines, zero shaded fills.</small>
                  </span>
                </label>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="action-btn action-btn--primary"
                  disabled={exportingKit}
                  onClick={async () => {
                    setExportingKit(true);
                    try {
                      await exportClassroomWallKitDocx({
                        sheet: wallSheet,
                        lang: wallLang,
                        grade: activeGrade,
                        orientation: wallOrientation,
                        ecoInkMode: wallEcoInk,
                        fontFamily: wallFont,
                      });
                    } finally {
                      setExportingKit(false);
                    }
                  }}
                >
                  <Download size={15} /> {exportingKit ? 'Exporting…' : 'Export Kit (.docx)'}
                </button>
                <button
                  type="button"
                  className="action-btn"
                  onClick={() => void handleSavePdf()}
                  disabled={savingPdf}
                >
                  <FileDown size={15} /> {savingPdf ? 'Saving…' : 'Save PDF'}
                </button>
                <button type="button" className="action-btn" onClick={handlePrint}>
                  <Printer size={15} /> Print
                </button>
              </div>
            </>
          ) : activeTab === 'offline-a4' ? (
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
                    <span>Handwriting ({handwritingSpacing})</span>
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
                  Grade {activeGrade} Phonics Words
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
                  Grade {activeGrade} Sight Words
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
                  value={selectedDrillId}
                  onChange={(e) => setSelectedDrillId(e.target.value)}
                >
                  {mathsDrills.map((drill) => (
                    <option key={drill.id} value={drill.id}>
                      {drill.label}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.25rem' }}>
                <button
                  type="button"
                  className="action-btn action-btn--primary"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => void handleSavePdf()}
                  disabled={savingPdf}
                >
                  <FileDown size={15} /> {savingPdf ? 'Saving PDF…' : 'Save PDF (A4)'}
                </button>
                <button
                  type="button"
                  className="action-btn"
                  style={{ justifyContent: 'center' }}
                  onClick={handlePrint}
                >
                  <Printer size={15} /> Print
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="canva-connect-card">
                <div className="canva-connect-head">
                  <span className="control-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Palette size={14} className="accent-primary" /> Canva Status
                  </span>
                  {canvaStatus?.connected ? (
                    <span className="status-pill status-pill--on-track">
                      <CheckCircle2 size={13} /> {canvaStatus.planTier}
                    </span>
                  ) : (
                    <span className="count-chip">Not Connected</span>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    Canva Connect OAuth is not linked in this local offline build. Open your real
                    Canva account directly in your browser, or use AletheiaTeacher&apos;s built-in
                    Offline A4 Studio and Classroom Wall Kit for instant PDF &amp; Word exports.
                  </span>
                  <a
                    href={CANVA_EXTERNAL_URLS.education}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-btn action-btn--primary"
                    style={{ justifyContent: 'center', textDecoration: 'none' }}
                  >
                    <ExternalLink size={14} /> Open Canva for Education ↗
                  </a>
                  <a
                    href={CANVA_EXTERNAL_URLS.home}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-btn"
                    style={{ justifyContent: 'center', textDecoration: 'none' }}
                  >
                    <ExternalLink size={14} /> Open Canva.com ↗
                  </a>
                  <button
                    type="button"
                    className="action-btn"
                    style={{ justifyContent: 'center' }}
                    onClick={() => setActiveTab('offline-a4')}
                  >
                    <Printer size={14} /> Use Offline A4 Studio Instead
                  </button>
                  <button
                    type="button"
                    className="action-btn"
                    style={{ justifyContent: 'center' }}
                    onClick={onOpenSettings}
                  >
                    <Settings size={14} /> View Canva Info in Settings
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Right Live A4 Preview */}
        <section className="a4-preview-stage" aria-label="Live A4 page preview">
          <div className="a4-stage-bar">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <Sparkles size={14} className="accent-primary" />
              {`Live A4 Preview (Grade ${activeGrade} • Term ${activeTerm} • ${handwritingSpacing})`}
            </span>
            <span>Groups: {groupsLabel}</span>
          </div>

          {activeTab === 'wall-kit' ? (
            (() => {
              const kit = buildClassroomWallKitContent(wallSheet, wallLang, activeGrade);
              return (
                <div
                  className={`a4-sheet ${wallEcoInk ? 'a4-sheet--eco-ink' : ''}`.trim()}
                  style={{
                    maxWidth: wallOrientation === 'landscape' ? '920px' : '720px',
                    fontFamily: `'${wallFont}', "Teachers Pet", "ABC Junior Typing", "Century Gothic", sans-serif`,
                  }}
                >
                  <div className="a4-header">
                    <div>
                      <h2>{kit.title}</h2>
                      <p>{kit.subtitle}</p>
                    </div>
                    <span className="count-chip">
                      {wallLang.toUpperCase()} • {wallOrientation}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${Math.min(kit.columns, 7)}, minmax(0, 1fr))`,
                      gap: '0.55rem',
                    }}
                  >
                    {kit.items.map((item, idx) => (
                      <div
                        key={`${item}-${idx}`}
                        className="flashcard-tile"
                        style={{
                          minHeight: kit.columns >= 7 ? '56px' : '74px',
                          padding: '0.55rem',
                          border: wallEcoInk ? '1.5px solid #000000' : undefined,
                        }}
                      >
                        <span
                          className="flashcard-word"
                          style={{ fontSize: kit.columns >= 7 ? '1.15rem' : '1.3rem' }}
                        >
                          {item}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="a4-sheet">
            <div className="a4-header">
              <div>
                <h2>
                  {`Grade ${activeGrade} • Term ${activeTerm} ${
                    effectivePreviewFormat === 'handwriting-strip'
                      ? `Handwriting Strip (${handwritingSpacing})`
                      : effectivePreviewFormat === 'flashcards'
                        ? 'Phonics & Sight Word Flashcards'
                        : 'CAPS Practice Worksheet'
                  }`}
                </h2>
                <p>
                  Theme: {themeTitle} • Groups: {groupsLabel}
                </p>
              </div>
              <span className="count-chip">CAPS Aligned</span>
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
                    <span className="flashcard-tag">Grade {activeGrade} Phonics</span>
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
                    <span>1. Phonics: Read &amp; Write Focus Words</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      DBE HL {hlDbePages}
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
                        DBE Maths {mathsDbePages}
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
                  : 'AletheiaTeacher Beta 0.1 • Print Studio'}
              </span>
              <span>
                Grade {activeGrade} • Term {activeTerm} • POPIA Safe
              </span>
            </div>
          </div>
          )}
        </section>
      </div>
    </div>
  );
}
