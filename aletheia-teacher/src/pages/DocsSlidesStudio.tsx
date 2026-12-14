import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  FileDown,
  FilePlus2,
  FileText,
  FolderOpen,
  Info,
  Languages,
  Maximize2,
  Presentation,
  Printer,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  WordEditorPanel,
  type WordEditorHandle,
} from '../components/docs-slides/WordEditorPanel';
import { SlidesEditorPanel } from '../components/docs-slides/SlidesEditorPanel';
import { useI18n } from '../i18n/LanguageContext';
import { dataProvider, WORKSPACE_CHANGE_EVENT } from '../services/dataProvider';
import {
  aiGenerateSlideDeck,
  aiGenerateWordDocument,
  aiTransformSelectedText,
  createStarterSlidesDraft,
  createStarterWordDraft,
  deleteSavedDraft,
  duplicateSavedDraft,
  exportRichWordToDocx,
  exportStudioSlidesToPptx,
  loadSavedDrafts,
  upsertSavedDraft,
  type InlineTextAction,
  type SlidesStudioDraft,
  type StudioDraft,
  type WordStudioDraft,
} from '../services/docsSlidesService';
import { getActiveProviderLabel, isAiConfigured } from '../services/geminiAssistant';
import { DEFAULT_SINGLE_STOREY_FONT } from '../services/officeGenerator';
import {
  getWindowsPrintPreviewHint,
  printCurrentView,
  saveCurrentViewAsPdf,
} from '../services/printService';
import type { FoundationGrade, Learner } from '../types/teacher';
import '../styles/pages.css';
import '../styles/studio-assessment.css';
import '../styles/docs-slides.css';

type StudioMode = 'word' | 'slides';

export function DocsSlidesStudio() {
  const { t, lang } = useI18n();
  const [mode, setMode] = useState<StudioMode>('word');
  const [savingPdf, setSavingPdf] = useState(false);
  const [grade, setGrade] = useState<FoundationGrade>(2);
  const [term, setTerm] = useState<1 | 2 | 3 | 4>(1);
  const [schoolName, setSchoolName] = useState('');
  const [hl, setHl] = useState('English');
  const [fal, setFal] = useState('Afrikaans');
  const [schoolFontName, setSchoolFontName] = useState(DEFAULT_SINGLE_STOREY_FONT);
  const [learners, setLearners] = useState<Learner[]>([]);

  // Active drafts
  const [wordDraft, setWordDraft] = useState<WordStudioDraft>(() =>
    createStarterWordDraft({
      grade: 2,
      term: 1,
      schoolName: '',
      hl: 'English',
      fal: 'Afrikaans',
      fontFamily: DEFAULT_SINGLE_STOREY_FONT,
    }),
  );
  const [slidesDraft, setSlidesDraft] = useState<SlidesStudioDraft>(() =>
    createStarterSlidesDraft({
      grade: 2,
      term: 1,
      fontFamily: DEFAULT_SINGLE_STOREY_FONT,
    }),
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [presenting, setPresenting] = useState(false);

  // Saved drafts drawer state
  const [savedDrafts, setSavedDrafts] = useState<StudioDraft[]>(() => loadSavedDrafts());
  const [showDraftsPanel, setShowDraftsPanel] = useState(false);
  const [draftFilter, setDraftFilter] = useState<'all' | 'word' | 'slides'>('all');

  // Inline AI Co-Pilot panel state
  const [showAiPanel, setShowAiPanel] = useState(true);
  const [aiPrompt, setAiPrompt] = useState('');
  const [selectedSnippet, setSelectedSnippet] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState<string | null>(null);

  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const wordEditorRef = useRef<WordEditorHandle | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    let active = true;
    const syncWorkspace = async () => {
      const [settings, loadedLearners] = await Promise.all([
        dataProvider.getSettings(),
        dataProvider.getLearners(),
      ]);
      if (!active) return;
      setGrade(settings.grade);
      setTerm(settings.term);
      setSchoolName(settings.schoolName);
      setHl(settings.languageOfInstruction || 'English');
      setFal(settings.firstAdditionalLanguage || 'Afrikaans');
      const font = settings.schoolFontName || DEFAULT_SINGLE_STOREY_FONT;
      setSchoolFontName(font);
      setLearners(loadedLearners);
    };

    void syncWorkspace();
    const onChange = () => void syncWorkspace();
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onChange);
    return () => {
      active = false;
      window.removeEventListener(WORKSPACE_CHANGE_EVENT, onChange);
    };
  }, []);

  const activeTitle = mode === 'word' ? wordDraft.title : slidesDraft.title;
  const setActiveTitle = (title: string) => {
    if (mode === 'word') {
      setWordDraft((prev) => ({ ...prev, title }));
    } else {
      setSlidesDraft((prev) => ({ ...prev, title }));
    }
  };

  const handleSaveDraft = () => {
    const target: StudioDraft =
      mode === 'word'
        ? { ...wordDraft, grade }
        : { ...slidesDraft, grade };
    const next = upsertSavedDraft(target);
    setSavedDrafts(next);
    showToast(`Saved "${target.title}" locally.`);
  };

  const handleNewDraft = () => {
    if (mode === 'word') {
      setWordDraft(
        createStarterWordDraft({
          grade,
          term,
          schoolName,
          hl,
          fal,
          fontFamily: schoolFontName,
        }),
      );
      showToast('Created a new Word worksheet draft.');
    } else {
      setSlidesDraft(
        createStarterSlidesDraft({
          grade,
          term,
          fontFamily: schoolFontName,
        }),
      );
      setActiveSlideIdx(0);
      showToast('Created a new PowerPoint slide deck.');
    }
  };

  const handleOpenDraft = (draft: StudioDraft) => {
    if (draft.kind === 'word') {
      setWordDraft(draft);
      setMode('word');
    } else {
      setSlidesDraft(draft);
      setActiveSlideIdx(0);
      setMode('slides');
    }
    showToast(`Opened "${draft.title}".`);
  };

  const handleDuplicateDraft = (id: string) => {
    const { drafts, copy } = duplicateSavedDraft(id);
    setSavedDrafts(drafts);
    if (copy) {
      handleOpenDraft(copy);
    }
  };

  const handleDeleteDraft = (id: string) => {
    setSavedDrafts(deleteSavedDraft(id));
    showToast('Deleted saved draft.');
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      if (mode === 'word') {
        await exportRichWordToDocx(wordDraft);
        showToast('Exported formatted Word (.docx) file.');
      } else {
        await exportStudioSlidesToPptx(slidesDraft);
        showToast('Exported PowerPoint (.pptx) file.');
      }
    } finally {
      setExporting(false);
    }
  };

  /* ---------- Inline AI Co-Pilot Actions ---------- */

  const handleAiGenerateFull = async () => {
    setAiBusy(true);
    setAiStatus(null);
    try {
      if (mode === 'word') {
        const res = await aiGenerateWordDocument({
          prompt: aiPrompt,
          grade,
          term,
          schoolName,
          hl,
          fal,
          learners,
        });
        setWordDraft((prev) => ({
          ...prev,
          title: res.title,
          html: res.html,
        }));
        wordEditorRef.current?.setHtmlContent(res.html);
        setAiStatus(res.note);
      } else {
        const res = await aiGenerateSlideDeck({
          prompt: aiPrompt,
          grade,
          term,
          hl,
          fal,
          learners,
        });
        setSlidesDraft((prev) => ({
          ...prev,
          title: res.title,
          slides: res.slides,
        }));
        setActiveSlideIdx(0);
        setAiStatus(res.note);
      }
    } finally {
      setAiBusy(false);
    }
  };

  const handleAiInlineAction = async (action: InlineTextAction) => {
    setAiBusy(true);
    setAiStatus(null);
    try {
      if (mode === 'word') {
        const selection = wordEditorRef.current?.getSelectedText().trim() || selectedSnippet.trim();
        const inputText = selection || aiPrompt.trim();
        if (!inputText) {
          setAiStatus('Highlight text on the Word page (or type in the box above) first.');
          return;
        }
        const res = await aiTransformSelectedText({
          text: inputText,
          action,
          grade,
          hl,
          fal,
          learners,
        });
        if (res.text) {
          wordEditorRef.current?.replaceSelectionOrAppend(res.text);
        }
        setAiStatus(res.note);
      } else {
        const current = slidesDraft.slides[activeSlideIdx];
        if (!current) return;
        const sourceText =
          aiPrompt.trim() ||
          [current.title, current.subtitle, ...current.items.filter(Boolean)].join('\n');
        const res = await aiTransformSelectedText({
          text: sourceText,
          action,
          grade,
          hl,
          fal,
          learners,
        });
        if (res.text) {
          const lines = res.text
            .split(/\r?\n/)
            .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
            .filter(Boolean);
          setSlidesDraft((prev) => ({
            ...prev,
            slides: prev.slides.map((s) =>
              s.id === current.id
                ? {
                    ...s,
                    items: lines.length > 0 ? lines : [res.text],
                  }
                : s,
            ),
          }));
        }
        setAiStatus(res.note);
      }
    } finally {
      setAiBusy(false);
    }
  };

  const filteredDrafts = savedDrafts.filter((d) =>
    draftFilter === 'all' ? true : d.kind === draftFilter,
  );
  const aiLive = isAiConfigured();
  const providerLabel = getActiveProviderLabel();

  return (
    <div className="page-stack ds-page-stack">
      {/* Studio Header Bar */}
      <div className="ds-header-bar">
        <div className="ds-header-left">
          <div className="studio-mode-tabs" role="tablist" aria-label="Docs and Slides mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'word'}
              className={`studio-mode-tab ${mode === 'word' ? 'studio-mode-tab--active' : ''}`.trim()}
              onClick={() => setMode('word')}
            >
              <FileText size={15} /> {t('docsSlides.wordTab')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'slides'}
              className={`studio-mode-tab ${mode === 'slides' ? 'studio-mode-tab--active' : ''}`.trim()}
              onClick={() => setMode('slides')}
            >
              <Presentation size={15} /> {t('docsSlides.slidesTab')}
            </button>
          </div>

          <input
            type="text"
            className="theme-input ds-title-input"
            value={activeTitle}
            onChange={(e) => setActiveTitle(e.target.value)}
            aria-label="Draft title"
            placeholder="Untitled draft…"
          />
        </div>

        <div className="ds-header-actions">
          <button
            type="button"
            className={`action-btn ${showDraftsPanel ? 'action-btn--primary' : ''}`.trim()}
            onClick={() => setShowDraftsPanel((p) => !p)}
          >
            <FolderOpen size={14} /> {t('docsSlides.savedDrafts')} ({savedDrafts.length})
          </button>

          <button type="button" className="action-btn" onClick={handleNewDraft}>
            <FilePlus2 size={14} /> New
          </button>

          <button type="button" className="action-btn" onClick={handleSaveDraft}>
            <Save size={14} /> {t('docsSlides.saveDraft')}
          </button>

          {mode === 'word' && (
            <>
              <button
                type="button"
                className="action-btn"
                onClick={async () => {
                  setSavingPdf(true);
                  try {
                    const isLandscape = wordDraft.orientation === 'landscape' || wordDraft.twoUpA5;
                    const res = await saveCurrentViewAsPdf({
                      landscape: isLandscape,
                      defaultFileName: `${(wordDraft.title || 'AletheiaTeacher-Worksheet').replace(/\s+/g, '_')}.pdf`,
                    });
                    if (res.ok && res.filePath) {
                      showToast(`Saved PDF: ${res.filePath}`);
                    } else if (!res.canceled && res.error) {
                      showToast(`PDF export error: ${res.error}`);
                    }
                  } finally {
                    setSavingPdf(false);
                  }
                }}
                disabled={savingPdf}
              >
                <FileDown size={14} /> {savingPdf ? 'Saving PDF…' : 'Save PDF'}
              </button>
              <button
                type="button"
                className="action-btn"
                onClick={() =>
                  printCurrentView({
                    landscape: wordDraft.orientation === 'landscape' || wordDraft.twoUpA5,
                  })
                }
              >
                <Printer size={14} /> Print
              </button>
            </>
          )}

          {mode === 'slides' && (
            <button
              type="button"
              className="action-btn"
              onClick={() => setPresenting(true)}
              title="Present slides fullscreen on classroom projector"
            >
              <Maximize2 size={14} /> Present
            </button>
          )}

          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={() => void handleExport()}
            disabled={exporting}
          >
            <Download size={14} />
            {exporting ? 'Exporting…' : mode === 'word' ? 'Export .docx' : 'Export .pptx'}
          </button>

          <button
            type="button"
            className={`action-btn ${showAiPanel ? 'action-btn--primary' : ''}`.trim()}
            onClick={() => setShowAiPanel((p) => !p)}
            title="Toggle inline AI Co-Pilot"
          >
            <Sparkles size={14} /> AI Co-Pilot
          </button>
        </div>
      </div>

      {toast && (
        <div className="ds-toast" role="status">
          <CheckCircle2 size={14} className="accent-success" />
          <span>{toast}</span>
        </div>
      )}

      {mode === 'word' && (
        <div className="print-hint-banner" role="note">
          <Info size={14} style={{ flexShrink: 0 }} />
          <span>{getWindowsPrintPreviewHint(lang)}</span>
        </div>
      )}

      {/* Main 3-Pane Studio Workspace */}
      <div
        className={`ds-workspace-grid ${showDraftsPanel ? 'ds-workspace-grid--with-drafts' : ''} ${
          showAiPanel ? 'ds-workspace-grid--with-ai' : ''
        }`.trim()}
      >
        {/* Left: Saved Drafts Panel (toggleable) */}
        {showDraftsPanel && (
          <aside className="ds-side-panel" aria-label="Saved local drafts">
            <div className="ds-side-panel-head">
              <strong>Saved Drafts</strong>
              <span className="count-chip">{savedDrafts.length}</span>
            </div>

            <div className="filter-tabs" role="tablist" aria-label="Filter saved drafts">
              {(['all', 'word', 'slides'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={draftFilter === f}
                  className={`filter-tab-btn ${draftFilter === f ? 'filter-tab-btn--active' : ''}`.trim()}
                  onClick={() => setDraftFilter(f)}
                >
                  {f === 'all' ? 'All' : f === 'word' ? 'Word' : 'Slides'}
                </button>
              ))}
            </div>

            <div className="ds-draft-list">
              {filteredDrafts.length === 0 ? (
                <p className="ds-empty-note">
                  No saved drafts yet. Click <strong>Save Draft</strong> above to store your work
                  locally on this PC.
                </p>
              ) : (
                filteredDrafts.map((d) => {
                  const isCurrent =
                    (mode === 'word' && d.id === wordDraft.id) ||
                    (mode === 'slides' && d.id === slidesDraft.id);
                  return (
                    <div
                      key={d.id}
                      className={`ds-draft-item ${isCurrent ? 'ds-draft-item--active' : ''}`.trim()}
                    >
                      <button
                        type="button"
                        className="ds-draft-open-btn"
                        onClick={() => handleOpenDraft(d)}
                      >
                        <span className="ds-draft-title">
                          {d.kind === 'word' ? <FileText size={13} /> : <Presentation size={13} />}
                          <span>{d.title}</span>
                        </span>
                        <span className="ds-draft-meta">
                          Grade {d.grade} • {new Date(d.updatedAt).toLocaleDateString('en-ZA')}
                        </span>
                      </button>

                      <div className="ds-draft-actions">
                        <button
                          type="button"
                          className="ds-mini-btn"
                          title="Duplicate draft"
                          onClick={() => handleDuplicateDraft(d.id)}
                        >
                          <Copy size={12} />
                        </button>
                        <button
                          type="button"
                          className="ds-mini-btn"
                          title="Delete draft"
                          onClick={() => handleDeleteDraft(d.id)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* Center: Word Document Editor OR PowerPoint Slide Builder */}
        <section className="ds-editor-main" aria-label="Active editor">
          {mode === 'word' ? (
            <WordEditorPanel
              ref={wordEditorRef}
              draft={wordDraft}
              schoolFontName={schoolFontName}
              onChange={(patch) => setWordDraft((prev) => ({ ...prev, ...patch }))}
              onSelectionChange={setSelectedSnippet}
            />
          ) : (
            <SlidesEditorPanel
              draft={slidesDraft}
              activeSlideIdx={activeSlideIdx}
              grade={grade}
              term={term}
              schoolFontName={schoolFontName}
              presenting={presenting}
              onSelectSlide={setActiveSlideIdx}
              onChangeDraft={(patch) => setSlidesDraft((prev) => ({ ...prev, ...patch }))}
              onStopPresenting={() => setPresenting(false)}
            />
          )}
        </section>

        {/* Right: Inline AI Co-Pilot Panel */}
        {showAiPanel && (
          <aside className="ds-side-panel ds-ai-panel" aria-label="Inline AI Co-Pilot">
            <div className="ds-side-panel-head">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Sparkles size={15} className="accent-secondary" /> Inline AI Co-Pilot
              </strong>
              <span
                className={`status-pill ${aiLive ? 'status-pill--on-track' : 'status-pill--attention'}`}
                style={{ fontSize: '0.68rem' }}
              >
                {aiLive ? `Live ${providerLabel}` : 'Offline CAPS'}
              </span>
            </div>

            <div className="ds-ai-meta">
              Grade {grade} • Term {term} • HL: <strong>{hl}</strong> / FAL: <strong>{fal}</strong>
            </div>

            <div className="control-group">
              <label htmlFor="ds-ai-prompt" className="control-label">
                {mode === 'word'
                  ? 'Generate Worksheet or Parent Letter'
                  : 'Generate Multi-Slide Deck'}
              </label>
              <textarea
                id="ds-ai-prompt"
                rows={3}
                className="control-textarea"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={
                  mode === 'word'
                    ? `e.g., Grade ${grade} sh- phonics worksheet with SA coins drill`
                    : `e.g., 4-slide Grade ${grade} Morning Ring & Healthy Habits deck`
                }
              />
              <button
                type="button"
                className="action-btn action-btn--primary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => void handleAiGenerateFull()}
                disabled={aiBusy}
              >
                <Wand2 size={14} />
                {aiBusy
                  ? 'Working…'
                  : mode === 'word'
                    ? 'Generate Full Word Document'
                    : 'Generate 4-Slide Deck'}
              </button>
            </div>

            <div className="ds-ai-divider" />

            <div className="control-group">
              <span className="control-label">
                {mode === 'word'
                  ? 'Edit Selected Text in Page'
                  : 'Transform Active Slide Content'}
              </span>
              {mode === 'word' && selectedSnippet.trim() && (
                <div className="ds-selection-preview">
                  Selected: &ldquo;{selectedSnippet.trim().slice(0, 72)}
                  {selectedSnippet.trim().length > 72 ? '…' : ''}&rdquo;
                </div>
              )}

              <div className="ds-ai-action-grid">
                <button
                  type="button"
                  className="action-btn"
                  disabled={aiBusy}
                  onClick={() => void handleAiInlineAction('rewrite')}
                >
                  Rewrite
                </button>
                <button
                  type="button"
                  className="action-btn"
                  disabled={aiBusy}
                  onClick={() => void handleAiInlineAction('simplify')}
                >
                  Simplify
                </button>
                <button
                  type="button"
                  className="action-btn"
                  disabled={aiBusy}
                  onClick={() => void handleAiInlineAction('expand')}
                >
                  Expand
                </button>
                <button
                  type="button"
                  className="action-btn"
                  disabled={aiBusy}
                  onClick={() => void handleAiInlineAction('translate-fal')}
                >
                  <Languages size={13} /> → {fal}
                </button>
                <button
                  type="button"
                  className="action-btn"
                  disabled={aiBusy}
                  onClick={() => void handleAiInlineAction('translate-hl')}
                >
                  <Languages size={13} /> → {hl}
                </button>
              </div>
            </div>

            {aiStatus && <div className="ds-ai-status">{aiStatus}</div>}

            <div className="ds-popia-note">
              <ShieldCheck size={14} className="accent-success" />
              <span>POPIA: Do not enter learner names, ID numbers, or medical notes in AI prompts.</span>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
