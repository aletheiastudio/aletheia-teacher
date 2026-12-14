import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  FilePlus2,
  FileText,
  Plus,
  Presentation,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { getGradeCapsBundle } from '../data/capsCurriculum';
import {
  AFRIKAANS_KLANKE_PRESETS,
  JOLLY_PHONICS_GROUPS,
} from '../data/jollyPhonics';
import { dataProvider, WORKSPACE_CHANGE_EVENT } from '../services/dataProvider';
import {
  DEFAULT_SINGLE_STOREY_FONT,
  SLIDE_LAYOUT_LABELS,
  WORD_BLOCK_LABELS,
  autoGenerateWithGeminiOrOffline,
  buildCapsDeckDraft,
  buildCapsWordDraft,
  createBlankDeckDraft,
  createBlankWordDraft,
  createSlide,
  createWordBlock,
  exportPowerPointDeck,
  exportWordDocument,
  type GuidedDocType,
  type PptxDeckDraft,
  type SlideLayoutType,
  type WordBlockType,
  type WordDocDraft,
} from '../services/officeGenerator';
import type { FoundationGrade, Learner } from '../types/teacher';
import '../styles/pages.css';
import '../styles/studio-assessment.css';
import '../styles/document-onboarding.css';

type BuilderMode = 'docx' | 'pptx';

const SLIDE_THEME_COLORS = [
  { label: 'Ocean Cyan', hex: '0284C7' },
  { label: 'Aletheia Violet', hex: 'A21CAF' },
  { label: 'Warm Coral', hex: 'EA580C' },
  { label: 'On-Track Green', hex: '15803D' },
];

export function DocumentStudio() {
  const [mode, setMode] = useState<BuilderMode>('docx');
  const [activeGrade, setActiveGrade] = useState<FoundationGrade>(2);
  const [activeTerm, setActiveTerm] = useState<1 | 2 | 3 | 4>(1);
  const [schoolName, setSchoolName] = useState('');
  const [learners, setLearners] = useState<Learner[]>([]);
  const [availableGroups, setAvailableGroups] = useState<string[]>([
    'Lions',
    'Zebras',
    'Springboks',
  ]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([
    'Lions',
    'Zebras',
    'Springboks',
  ]);

  // Guided Auto-Create bar state
  const [guidedType, setGuidedType] = useState<GuidedDocType>('worksheet');
  const [guidedTopic, setGuidedTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Dual-language (HL + FAL) and staffroom print controls
  const [homeLanguage, setHomeLanguage] = useState('English');
  const [firstAdditionalLanguage, setFirstAdditionalLanguage] = useState('Afrikaans');
  const [fontFamily, setFontFamily] = useState(DEFAULT_SINGLE_STOREY_FONT);
  const [ecoInkMode, setEcoInkMode] = useState(false);
  const [twoUpA5, setTwoUpA5] = useState(false);
  const [phonicsPresetKey, setPhonicsPresetKey] = useState<string>('jp-6');

  const handleApplyPhonicsPreset = () => {
    if (phonicsPresetKey.startsWith('jp-')) {
      const grpNum = Number(phonicsPresetKey.replace('jp-', ''));
      const grp = JOLLY_PHONICS_GROUPS.find((g) => g.group === grpNum) ?? JOLLY_PHONICS_GROUPS[0];
      if (mode === 'docx') {
        setWordDraft((prev) => ({
          ...prev,
          blocks: [
            ...prev.blocks,
            {
              id: `jp-blk-${Date.now()}`,
              type: 'phonics-box',
              heading: `Jolly Phonics — ${grp.label}`,
              body: `Sounds: ${grp.sounds.join('  ')} • Tricky Words: ${grp.trickyWords.join(', ')}`,
              items: grp.blendWords,
            },
          ],
        }));
      } else {
        const nextSlides = [
          ...deckDraft.slides,
          {
            id: `jp-sl-${Date.now()}`,
            layout: 'flashcard' as const,
            title: `Jolly Phonics — ${grp.label}`,
            subtitle: `Tricky Words: ${grp.trickyWords.join(' • ')}`,
            bullets: grp.blendWords.slice(0, 6),
            notes: `Practise sounds: ${grp.sounds.join(', ')}`,
            accentHex: 'A21CAF',
          },
        ];
        setDeckDraft({ ...deckDraft, slides: nextSlides });
        setActiveSlideIdx(nextSlides.length - 1);
      }
      setStatusMessage(`Inserted Jolly Phonics ${grp.label} into ${mode === 'docx' ? 'Word worksheet' : 'slide deck'}.`);
    } else {
      const afr = AFRIKAANS_KLANKE_PRESETS.find((a) => a.id === phonicsPresetKey) ?? AFRIKAANS_KLANKE_PRESETS[0];
      if (mode === 'docx') {
        setWordDraft((prev) => ({
          ...prev,
          blocks: [
            ...prev.blocks,
            {
              id: `afr-blk-${Date.now()}`,
              type: 'phonics-box',
              heading: afr.label,
              body: `Klanke: ${afr.klanke.join('  ')} • Sigwoorde: ${afr.sigwoorde.join(', ')}`,
              items: afr.woorde,
            },
          ],
        }));
      } else {
        const nextSlides = [
          ...deckDraft.slides,
          {
            id: `afr-sl-${Date.now()}`,
            layout: 'flashcard' as const,
            title: afr.label,
            subtitle: `Sigwoorde: ${afr.sigwoorde.join(' • ')}`,
            bullets: afr.woorde.slice(0, 6),
            notes: `Klanke: ${afr.klanke.join(', ')}`,
            accentHex: '0284C7',
          },
        ];
        setDeckDraft({ ...deckDraft, slides: nextSlides });
        setActiveSlideIdx(nextSlides.length - 1);
      }
      setStatusMessage(`Inserted ${afr.label} into ${mode === 'docx' ? 'Word worksheet' : 'slide deck'}.`);
    }
  };

  // Word block editor state
  const [wordDraft, setWordDraft] = useState<WordDocDraft>(() =>
    buildCapsWordDraft('worksheet', 2, 1, '', ['Lions', 'Zebras', 'Springboks']),
  );
  const [newBlockType, setNewBlockType] = useState<WordBlockType>('phonics-box');

  // PowerPoint slide editor state
  const [deckDraft, setDeckDraft] = useState<PptxDeckDraft>(() =>
    buildCapsDeckDraft(2, 1, '', ['Lions', 'Zebras', 'Springboks']),
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [newSlideLayout, setNewSlideLayout] = useState<SlideLayoutType>('flashcard');

  const syncFromWorkspace = async () => {
    const [settings, groups, loadedLearners] = await Promise.all([
      dataProvider.getSettings(),
      dataProvider.getAbilityGroups(),
      dataProvider.getLearners(),
    ]);
    setActiveGrade(settings.grade);
    setActiveTerm(settings.term);
    setSchoolName(settings.schoolName);
    setAvailableGroups(groups);
    setSelectedGroups(groups);
    setLearners(loadedLearners);
    setHomeLanguage(settings.languageOfInstruction);
    setFirstAdditionalLanguage(settings.firstAdditionalLanguage);
    const activeFont = settings.schoolFontName || DEFAULT_SINGLE_STOREY_FONT;
    setFontFamily(activeFont);

    const langOptions = {
      homeLanguage: settings.languageOfInstruction,
      firstAdditionalLanguage: settings.firstAdditionalLanguage,
      fontFamily: activeFont,
    };
    const bundle = getGradeCapsBundle(settings.grade, settings.term);
    setGuidedTopic(bundle.plan.lifeSkillsTheme);
    setWordDraft(
      buildCapsWordDraft(
        'worksheet',
        settings.grade,
        settings.term,
        '',
        groups,
        settings.schoolName,
        langOptions,
      ),
    );
    setDeckDraft(buildCapsDeckDraft(settings.grade, settings.term, '', groups, langOptions));
    setActiveSlideIdx(0);
  };

  useEffect(() => {
    void syncFromWorkspace();
    const handler = () => void syncFromWorkspace();
    window.addEventListener(WORKSPACE_CHANGE_EVENT, handler);
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, handler);
  }, []);

  const toggleGroup = (group: string) => {
    setSelectedGroups((prev) => {
      const next = prev.includes(group)
        ? prev.length > 1
          ? prev.filter((g) => g !== group)
          : prev
        : [...prev, group];
      setWordDraft((d) => ({ ...d, groups: next }));
      setDeckDraft((d) => ({ ...d, groups: next }));
      return next;
    });
  };

  const handleAutoGenerate = async () => {
    setGenerating(true);
    setStatusMessage(null);
    const res = await autoGenerateWithGeminiOrOffline({
      docType: guidedType,
      grade: activeGrade,
      term: activeTerm,
      topic: guidedTopic,
      groups: selectedGroups,
      schoolName,
      learners,
      homeLanguage,
      firstAdditionalLanguage,
      ecoInkMode,
      twoUpA5Layout: twoUpA5,
      fontFamily,
    });

    if (res.deckDraft) {
      setDeckDraft(res.deckDraft);
      setActiveSlideIdx(0);
      setMode('pptx');
    } else if (res.wordDraft) {
      setWordDraft(res.wordDraft);
      setMode('docx');
    }
    setStatusMessage(
      `Auto-generated Grade ${activeGrade} draft (${
        res.mode === 'live' ? 'Live AI' : 'Offline CAPS Engine'
      }). Every block/slide is ready for manual editing.`,
    );
    setGenerating(false);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      if (mode === 'docx') {
        await exportWordDocument(effectiveWordDraft);
        setStatusMessage('Exported formatted Word (.docx) file.');
      } else {
        await exportPowerPointDeck({
          ...deckDraft,
          homeLanguage,
          firstAdditionalLanguage,
          fontFamily,
        });
        setStatusMessage('Exported formatted PowerPoint (.pptx) file.');
      }
    } finally {
      setExporting(false);
    }
  };

  // Word Block Operations
  const moveBlock = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= wordDraft.blocks.length) return;
    const copy = [...wordDraft.blocks];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setWordDraft({ ...wordDraft, blocks: copy });
  };

  const duplicateBlock = (idx: number) => {
    const source = wordDraft.blocks[idx];
    const clone = { ...structuredClone(source), id: `blk-${Date.now()}` };
    const copy = [...wordDraft.blocks];
    copy.splice(idx + 1, 0, clone);
    setWordDraft({ ...wordDraft, blocks: copy });
  };

  // PowerPoint Slide Operations
  const moveSlide = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= deckDraft.slides.length) return;
    const copy = [...deckDraft.slides];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setDeckDraft({ ...deckDraft, slides: copy });
    setActiveSlideIdx(target);
  };

  const duplicateSlide = (idx: number) => {
    const source = deckDraft.slides[idx];
    const clone = { ...structuredClone(source), id: `sl-${Date.now()}` };
    const copy = [...deckDraft.slides];
    copy.splice(idx + 1, 0, clone);
    setDeckDraft({ ...deckDraft, slides: copy });
    setActiveSlideIdx(idx + 1);
  };

  const activeSlide = deckDraft.slides[activeSlideIdx] ?? deckDraft.slides[0];

  const effectiveWordDraft: WordDocDraft = {
    ...wordDraft,
    homeLanguage,
    firstAdditionalLanguage,
    fontFamily,
    ecoInkMode,
    twoUpA5Layout: twoUpA5,
  };

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Word (.docx) &amp; PowerPoint (.pptx) Studio</h1>
          <p className="page-subtitle">
            Grade {activeGrade} • Term {activeTerm} — Guided Auto-Create or full manual block &amp;
            slide editing with real Office export.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <div className="studio-mode-tabs" role="tablist" aria-label="Document Studio mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'docx'}
              className={`studio-mode-tab ${mode === 'docx' ? 'studio-mode-tab--active' : ''}`.trim()}
              onClick={() => setMode('docx')}
            >
              <FileText size={15} /> Word (.docx)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pptx'}
              className={`studio-mode-tab ${mode === 'pptx' ? 'studio-mode-tab--active' : ''}`.trim()}
              onClick={() => setMode('pptx')}
            >
              <Presentation size={15} /> PowerPoint (.pptx)
            </button>
          </div>

          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={handleExport}
            disabled={exporting}
          >
            <Download size={15} />
            {exporting ? 'Exporting…' : mode === 'docx' ? 'Export .docx' : 'Export .pptx'}
          </button>
        </div>
      </div>

      {/* Workflow 1: Guided Auto-Create Bar */}
      <section className="gemini-generate-bar" aria-label="Guided Auto-Create">
        <Sparkles size={17} className="accent-secondary" aria-hidden="true" />
        <select
          className="control-select"
          style={{ width: '215px' }}
          value={guidedType}
          onChange={(e) => setGuidedType(e.target.value as GuidedDocType)}
          aria-label="Document type"
        >
          <option value="worksheet">Worksheet (.docx)</option>
          <option value="homework">Homework Sheet (.docx)</option>
          <option value="bilingual-flashcards">Bilingual HL/FAL Flashcards (.docx)</option>
          <option value="parent-letter">Bilingual Parent Letter (.docx)</option>
          <option value="assessment-task">Assessment Task (.docx)</option>
          <option value="sias-summary">SIAS Summary (.docx)</option>
          <option value="pptx-deck">Classroom PowerPoint Deck (.pptx)</option>
        </select>

        <input
          type="text"
          className="theme-input gemini-generate-input"
          value={guidedTopic}
          onChange={(e) => setGuidedTopic(e.target.value)}
          placeholder={`Grade ${activeGrade} CAPS topic…`}
          aria-label="CAPS topic"
        />

        <button
          type="button"
          className="action-btn action-btn--primary"
          onClick={handleAutoGenerate}
          disabled={generating}
        >
          <Wand2 size={15} /> {generating ? 'Generating…' : 'Auto-Generate Draft'}
        </button>

        <button
          type="button"
          className="action-btn"
          onClick={() => {
            setMode('docx');
            setWordDraft(
              createBlankWordDraft(
                activeGrade,
                selectedGroups,
                schoolName,
                homeLanguage,
                firstAdditionalLanguage,
                fontFamily,
              ),
            );
            setStatusMessage('Started a blank Word (.docx) document.');
          }}
        >
          <FilePlus2 size={14} /> Start Blank Document
        </button>

        <button
          type="button"
          className="action-btn"
          onClick={() => {
            setMode('pptx');
            setDeckDraft(
              createBlankDeckDraft(
                activeGrade,
                selectedGroups,
                homeLanguage,
                firstAdditionalLanguage,
                fontFamily,
              ),
            );
            setActiveSlideIdx(0);
            setStatusMessage('Started a blank PowerPoint (.pptx) presentation.');
          }}
        >
          <Presentation size={14} /> Start Blank Presentation
        </button>

        {statusMessage && (
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--accent-success)', width: '100%' }}>
            {statusMessage}
          </span>
        )}
      </section>

      {/* Workflow 2: Full Manual Builder & Live Preview */}
      <div className="doc-studio-grid">
        {/* Left Editor Panel */}
        <section className="print-controls-panel" aria-label="Block and slide editor">
          <div className="control-group">
            <span className="control-label">Differentiated Ability Groups</span>
            <div className="toggle-pill-row">
              {availableGroups.map((group) => (
                <button
                  key={group}
                  type="button"
                  className={`toggle-pill-btn ${
                    selectedGroups.includes(group) ? 'toggle-pill-btn--active' : ''
                  }`.trim()}
                  onClick={() => toggleGroup(group)}
                >
                  {group}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">Jolly Phonics (1–7) &amp; Afrikaans Klanke</span>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <select
                className="control-select"
                aria-label="Jolly Phonics or Afrikaans Klanke preset"
                value={phonicsPresetKey}
                onChange={(e) => setPhonicsPresetKey(e.target.value)}
              >
                <optgroup label="Jolly Phonics Groups 1–7">
                  {JOLLY_PHONICS_GROUPS.map((g) => (
                    <option key={g.group} value={`jp-${g.group}`}>
                      {g.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Afrikaans Klanke (HL / FAL)">
                  {AFRIKAANS_KLANKE_PRESETS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </optgroup>
              </select>
              <button
                type="button"
                className="action-btn"
                onClick={handleApplyPhonicsPreset}
                title="Insert preset into active document or slide deck"
              >
                <Plus size={14} /> Insert
              </button>
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">
              Languages: HL {homeLanguage} + FAL {firstAdditionalLanguage} • Font: {fontFamily}
            </span>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
              Change in Settings → Classroom &amp; Languages.
            </span>
          </div>

          {mode === 'docx' && (
            <div className="control-group">
              <span className="control-label">Staffroom Print Controls</span>
              <label className="print-toggle-row">
                <input
                  type="checkbox"
                  checked={ecoInkMode}
                  onChange={(e) => setEcoInkMode(e.target.checked)}
                />
                <span>
                  <strong>Eco-Ink B&amp;W Copier Mode</strong>
                  <small>1.5pt black outlines, zero shaded or grey fills.</small>
                </span>
              </label>
              <label className="print-toggle-row">
                <input
                  type="checkbox"
                  checked={twoUpA5}
                  onChange={(e) => setTwoUpA5(e.target.checked)}
                />
                <span>
                  <strong>2-Up A5 Half-Page Layout</strong>
                  <small>Two copies side-by-side on landscape A4 — slice in half.</small>
                </span>
              </label>
            </div>
          )}

          {mode === 'docx' ? (
            <div className="doc-editor-stack">
              <div className="control-group">
                <label htmlFor="word-doc-title" className="control-label">
                  File Title (.docx)
                </label>
                <input
                  id="word-doc-title"
                  type="text"
                  className="theme-input"
                  value={wordDraft.title}
                  onChange={(e) => setWordDraft({ ...wordDraft, title: e.target.value })}
                />
              </div>

              {/* Add Block Picker */}
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <select
                  className="control-select"
                  value={newBlockType}
                  onChange={(e) => setNewBlockType(e.target.value as WordBlockType)}
                  aria-label="Choose Word block type to add"
                >
                  {(Object.keys(WORD_BLOCK_LABELS) as WordBlockType[]).map((bt) => (
                    <option key={bt} value={bt}>
                      {WORD_BLOCK_LABELS[bt]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="action-btn action-btn--primary"
                  onClick={() =>
                    setWordDraft({
                      ...wordDraft,
                      blocks: [
                        ...wordDraft.blocks,
                        createWordBlock(newBlockType, activeGrade, schoolName),
                      ],
                    })
                  }
                >
                  <Plus size={14} /> Block
                </button>
              </div>

              {/* Editable Blocks List */}
              {wordDraft.blocks.map((block, idx) => (
                <div key={block.id} className="doc-section-editor">
                  <div className="doc-section-editor-head">
                    <span className="control-label">
                      {idx + 1}. {WORD_BLOCK_LABELS[block.type]}
                    </span>
                    <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
                      <button
                        type="button"
                        className="drawer-close-btn"
                        disabled={idx === 0}
                        onClick={() => moveBlock(idx, -1)}
                        title="Move block up"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        className="drawer-close-btn"
                        disabled={idx === wordDraft.blocks.length - 1}
                        onClick={() => moveBlock(idx, 1)}
                        title="Move block down"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        className="drawer-close-btn"
                        onClick={() => duplicateBlock(idx)}
                        title="Duplicate block"
                      >
                        <Copy size={12} />
                      </button>
                      {wordDraft.blocks.length > 1 && (
                        <button
                          type="button"
                          className="drawer-close-btn"
                          onClick={() =>
                            setWordDraft({
                              ...wordDraft,
                              blocks: wordDraft.blocks.filter((b) => b.id !== block.id),
                            })
                          }
                          title="Delete block"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    className="theme-input"
                    value={block.heading}
                    onChange={(e) =>
                      setWordDraft({
                        ...wordDraft,
                        blocks: wordDraft.blocks.map((b) =>
                          b.id === block.id ? { ...b, heading: e.target.value } : b,
                        ),
                      })
                    }
                    placeholder="Block heading"
                  />

                  <textarea
                    className="control-textarea"
                    rows={2}
                    value={block.body}
                    onChange={(e) =>
                      setWordDraft({
                        ...wordDraft,
                        blocks: wordDraft.blocks.map((b) =>
                          b.id === block.id ? { ...b, body: e.target.value } : b,
                        ),
                      })
                    }
                    placeholder="Instructions or paragraph text…"
                  />

                  {block.type === 'custom-table' ? (
                    <textarea
                      className="control-textarea"
                      rows={3}
                      value={(block.tableRows ?? []).map((r) => r.join(' | ')).join('\n')}
                      onChange={(e) =>
                        setWordDraft({
                          ...wordDraft,
                          blocks: wordDraft.blocks.map((b) =>
                            b.id === block.id
                              ? {
                                  ...b,
                                  tableRows: e.target.value
                                    .split('\n')
                                    .map((line) => line.split('|').map((c) => c.trim())),
                                }
                              : b,
                          ),
                        })
                      }
                      placeholder="Col 1 | Col 2 | Col 3 (one row per line)"
                    />
                  ) : block.type !== 'letterhead' && block.type !== 'paragraph' ? (
                    <textarea
                      className="control-textarea"
                      rows={3}
                      value={block.items.join('\n')}
                      onChange={(e) =>
                        setWordDraft({
                          ...wordDraft,
                          blocks: wordDraft.blocks.map((b) =>
                            b.id === block.id ? { ...b, items: e.target.value.split('\n') } : b,
                          ),
                        })
                      }
                      placeholder="One word / drill item per line…"
                    />
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <div className="doc-editor-stack">
              <div className="control-group">
                <label htmlFor="pptx-deck-title" className="control-label">
                  Presentation Title (.pptx)
                </label>
                <input
                  id="pptx-deck-title"
                  type="text"
                  className="theme-input"
                  value={deckDraft.title}
                  onChange={(e) => setDeckDraft({ ...deckDraft, title: e.target.value })}
                />
              </div>

              {/* Add Slide with Layout */}
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <select
                  className="control-select"
                  value={newSlideLayout}
                  onChange={(e) => setNewSlideLayout(e.target.value as SlideLayoutType)}
                  aria-label="Choose slide layout"
                >
                  {(Object.keys(SLIDE_LAYOUT_LABELS) as SlideLayoutType[]).map((lt) => (
                    <option key={lt} value={lt}>
                      {SLIDE_LAYOUT_LABELS[lt]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="action-btn action-btn--primary"
                  onClick={() => {
                    const nextSlides = [...deckDraft.slides, createSlide(newSlideLayout, activeGrade)];
                    setDeckDraft({ ...deckDraft, slides: nextSlides });
                    setActiveSlideIdx(nextSlides.length - 1);
                  }}
                >
                  <Plus size={14} /> Slide
                </button>
              </div>

              {/* Visual Slide Strip */}
              <div className="toggle-pill-row">
                {deckDraft.slides.map((sl, idx) => (
                  <button
                    key={sl.id}
                    type="button"
                    className={`toggle-pill-btn ${
                      idx === activeSlideIdx ? 'toggle-pill-btn--active' : ''
                    }`.trim()}
                    onClick={() => setActiveSlideIdx(idx)}
                  >
                    {idx + 1}. {SLIDE_LAYOUT_LABELS[sl.layout].split(' ')[0]}
                  </button>
                ))}
              </div>

              {/* Active Slide Editor */}
              {activeSlide && (
                <div className="doc-section-editor">
                  <div className="doc-section-editor-head">
                    <span className="control-label">
                      Slide {activeSlideIdx + 1} • {SLIDE_LAYOUT_LABELS[activeSlide.layout]}
                    </span>
                    <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
                      <button
                        type="button"
                        className="drawer-close-btn"
                        disabled={activeSlideIdx === 0}
                        onClick={() => moveSlide(activeSlideIdx, -1)}
                        title="Move slide earlier"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        className="drawer-close-btn"
                        disabled={activeSlideIdx === deckDraft.slides.length - 1}
                        onClick={() => moveSlide(activeSlideIdx, 1)}
                        title="Move slide later"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        className="drawer-close-btn"
                        onClick={() => duplicateSlide(activeSlideIdx)}
                        title="Duplicate slide"
                      >
                        <Copy size={12} />
                      </button>
                      {deckDraft.slides.length > 1 && (
                        <button
                          type="button"
                          className="drawer-close-btn"
                          onClick={() => {
                            const next = deckDraft.slides.filter((s) => s.id !== activeSlide.id);
                            setDeckDraft({ ...deckDraft, slides: next });
                            setActiveSlideIdx(Math.max(0, activeSlideIdx - 1));
                          }}
                          title="Delete slide"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    className="theme-input"
                    value={activeSlide.title}
                    onChange={(e) =>
                      setDeckDraft({
                        ...deckDraft,
                        slides: deckDraft.slides.map((s) =>
                          s.id === activeSlide.id ? { ...s, title: e.target.value } : s,
                        ),
                      })
                    }
                    placeholder="Slide heading"
                  />

                  <input
                    type="text"
                    className="theme-input"
                    value={activeSlide.subtitle}
                    onChange={(e) =>
                      setDeckDraft({
                        ...deckDraft,
                        slides: deckDraft.slides.map((s) =>
                          s.id === activeSlide.id ? { ...s, subtitle: e.target.value } : s,
                        ),
                      })
                    }
                    placeholder="Slide subtitle"
                  />

                  <textarea
                    className="control-textarea"
                    rows={4}
                    value={activeSlide.bullets.join('\n')}
                    onChange={(e) =>
                      setDeckDraft({
                        ...deckDraft,
                        slides: deckDraft.slides.map((s) =>
                          s.id === activeSlide.id
                            ? { ...s, bullets: e.target.value.split('\n') }
                            : s,
                        ),
                      })
                    }
                    placeholder={
                      activeSlide.layout === 'two-column'
                        ? 'Left column bullets (one per line)…'
                        : 'Bullets or flashcard words (one per line)…'
                    }
                  />

                  {activeSlide.layout === 'two-column' && (
                    <textarea
                      className="control-textarea"
                      rows={3}
                      value={(activeSlide.rightBullets ?? []).join('\n')}
                      onChange={(e) =>
                        setDeckDraft({
                          ...deckDraft,
                          slides: deckDraft.slides.map((s) =>
                            s.id === activeSlide.id
                              ? { ...s, rightBullets: e.target.value.split('\n') }
                              : s,
                          ),
                        })
                      }
                      placeholder="Right column bullets (one per line)…"
                    />
                  )}

                  <input
                    type="text"
                    className="theme-input"
                    value={activeSlide.notes}
                    onChange={(e) =>
                      setDeckDraft({
                        ...deckDraft,
                        slides: deckDraft.slides.map((s) =>
                          s.id === activeSlide.id ? { ...s, notes: e.target.value } : s,
                        ),
                      })
                    }
                    placeholder="Teacher speaker notes…"
                  />

                  <div className="toggle-pill-row">
                    {SLIDE_THEME_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        className={`toggle-pill-btn ${
                          activeSlide.accentHex === c.hex ? 'toggle-pill-btn--active' : ''
                        }`.trim()}
                        onClick={() =>
                          setDeckDraft({
                            ...deckDraft,
                            slides: deckDraft.slides.map((s) =>
                              s.id === activeSlide.id ? { ...s, accentHex: c.hex } : s,
                            ),
                          })
                        }
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Live Preview Canvas */}
        <section className="a4-preview-stage" aria-label="Live document or slide preview">
          <div className="a4-stage-bar">
            <span>
              {mode === 'docx'
                ? `Live Word (.docx) Block Preview — ${wordDraft.blocks.length} blocks`
                : `Live 16:9 Slide Canvas — Slide ${activeSlideIdx + 1} of ${deckDraft.slides.length}`}
            </span>
            <span>Grade {activeGrade} • {selectedGroups.join(' • ')}</span>
          </div>

          {mode === 'docx' ? (
            <div
              className={`a4-sheet ${ecoInkMode ? 'a4-sheet--eco-ink' : ''} ${
                twoUpA5 ? 'a4-sheet--two-up' : ''
              }`.trim()}
              style={{ fontFamily: `'${fontFamily}', "Teachers Pet", "ABC Junior Typing", "Century Gothic", sans-serif` }}
            >
              {twoUpA5 && (
                <div className="two-up-note">
                  Preview shows one A5 half — export duplicates it side-by-side on landscape A4.
                </div>
              )}
              {wordDraft.blocks.map((block) => (
                <div key={block.id} className="a4-section">
                  <h3 className="a4-section-title">
                    <span>{block.heading}</span>
                    <span className="canva-tag">{WORD_BLOCK_LABELS[block.type]}</span>
                  </h3>
                  {block.body && (
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {block.body}
                    </p>
                  )}

                  {block.type === 'phonics-box' && (
                    <div className="word-pill-list">
                      {block.items.filter(Boolean).map((w, i) => (
                        <span key={`${block.id}-${i}`} className="word-pill word-pill--primary">
                          {w}
                        </span>
                      ))}
                    </div>
                  )}

                  {block.type === 'handwriting-lines' && (
                    <div className="handwriting-strip-list">
                      {block.items.filter(Boolean).map((w, i) => (
                        <div key={`${block.id}-${i}`} className="handwriting-strip-row">
                          <span className="handwriting-guide-word">{w}</span>
                          <div className="handwriting-lines" aria-hidden="true">
                            <div className="hw-line-solid" />
                            <div className="hw-line-dashed" />
                            <div className="hw-line-solid" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {block.type === 'maths-grid' && (
                    <div className="drill-grid">
                      {block.items.filter(Boolean).map((item, i) => (
                        <div key={`${block.id}-${i}`} className="drill-item">
                          {item}
                        </div>
                      ))}
                    </div>
                  )}

                  {block.type === 'custom-table' && block.tableRows && (
                    <table className="data-table">
                      <tbody>
                        {block.tableRows.map((row, rIdx) => (
                          <tr key={`${block.id}-r-${rIdx}`}>
                            {row.map((cell, cIdx) =>
                              rIdx === 0 ? (
                                <th key={`${block.id}-c-${cIdx}`}>{cell}</th>
                              ) : (
                                <td key={`${block.id}-c-${cIdx}`}>{cell || '—'}</td>
                              ),
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {(block.type === 'title-instructions' || block.type === 'signoff') &&
                    block.items.length > 0 && (
                      <ul className="focus-bullet-list">
                        {block.items.filter(Boolean).map((item, i) => (
                          <li key={`${block.id}-i-${i}`}>{item}</li>
                        ))}
                      </ul>
                    )}
                </div>
              ))}
              <div className="a4-footer">
                <span>
                  AletheiaTeacher Beta 0.2 • {ecoInkMode ? 'Eco-Ink B&W • ' : ''}
                  {twoUpA5 ? '2-Up A5 • ' : ''}Native .docx Studio
                </span>
                <span>Grade {activeGrade} • POPIA-Safe</span>
              </div>
            </div>
          ) : (
            activeSlide && (
              <div className="slide-preview-card">
                <div
                  className="slide-preview-topbar"
                  style={{ borderBottom: `3px solid #${activeSlide.accentHex}` }}
                >
                  <strong style={{ fontSize: '1.1rem' }}>{activeSlide.title}</strong>
                  <span className="count-chip">
                    {SLIDE_LAYOUT_LABELS[activeSlide.layout]} • {activeSlideIdx + 1}/
                    {deckDraft.slides.length}
                  </span>
                </div>
                <div className="slide-preview-body">
                  {activeSlide.subtitle && (
                    <div
                      style={{
                        fontSize: '0.92rem',
                        fontWeight: 700,
                        color: `#${activeSlide.accentHex}`,
                      }}
                    >
                      {activeSlide.subtitle}
                    </div>
                  )}

                  {activeSlide.layout === 'flashcard' ? (
                    <div className="flashcards-grid">
                      {activeSlide.bullets.filter(Boolean).map((w, i) => (
                        <div key={`fc-${i}`} className="flashcard-tile" style={{ minHeight: '72px', padding: '0.75rem' }}>
                          <span className="flashcard-word" style={{ fontSize: '1.25rem' }}>
                            {w}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : activeSlide.layout === 'two-column' ? (
                    <div className="wizard-form-grid">
                      <ul className="focus-bullet-list">
                        {activeSlide.bullets.filter(Boolean).map((b, i) => (
                          <li key={`lc-${i}`}>{b}</li>
                        ))}
                      </ul>
                      <ul className="focus-bullet-list">
                        {(activeSlide.rightBullets ?? []).filter(Boolean).map((b, i) => (
                          <li key={`rc-${i}`}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <ul
                      className="focus-bullet-list"
                      style={{ fontSize: '0.96rem', gap: '0.55rem', color: 'var(--text-primary)' }}
                    >
                      {activeSlide.bullets.filter(Boolean).map((b, i) => (
                        <li key={`sb-${i}`}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="slide-preview-notes">
                  <strong>Teacher Notes:</strong> {activeSlide.notes || 'None'}
                </div>
              </div>
            )
          )}
        </section>
      </div>
    </div>
  );
}
