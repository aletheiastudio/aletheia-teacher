import { useEffect, useState, type FormEvent } from 'react';
import {
  Download,
  FileText,
  KeyRound,
  Plus,
  Presentation,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { dataProvider } from '../services/dataProvider';
import {
  getStoredGeminiApiKey,
  setStoredGeminiApiKey,
} from '../services/geminiAssistant';
import {
  PPTX_TEMPLATE_PRESETS,
  WORD_TEMPLATE_PRESETS,
  exportPowerPointDeck,
  exportWordDocument,
  generateDeckDraftWithGemini,
  generateWordDraftWithGemini,
  type PptxDeckDraft,
  type WordDocDraft,
} from '../services/officeGenerator';
import type { Learner } from '../types/teacher';
import '../styles/pages.css';
import '../styles/studio-assessment.css';
import '../styles/document-onboarding.css';

type BuilderMode = 'docx' | 'pptx';

export function DocumentStudio() {
  const [mode, setMode] = useState<BuilderMode>('docx');
  const [gradeLabel, setGradeLabel] = useState('Grade 2B');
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
  const [customGroupInput, setCustomGroupInput] = useState('');

  // Draft states
  const [wordDraft, setWordDraft] = useState<WordDocDraft>(() =>
    WORD_TEMPLATE_PRESETS[0].build('Grade 2B', ['Lions', 'Zebras', 'Springboks']),
  );
  const [deckDraft, setDeckDraft] = useState<PptxDeckDraft>(() =>
    PPTX_TEMPLATE_PRESETS[0].build('Grade 2B', ['Lions', 'Zebras', 'Springboks']),
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  // Gemini generation & API key modal
  const [geminiPrompt, setGeminiPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getStoredGeminiApiKey());
  const [hasLiveKey, setHasLiveKey] = useState(() => Boolean(getStoredGeminiApiKey()));

  useEffect(() => {
    let active = true;
    Promise.all([
      dataProvider.getClassContext(),
      dataProvider.getAbilityGroups(),
      dataProvider.getLearners(),
    ]).then(([ctx, groups, loadedLearners]) => {
      if (!active) return;
      const label = `Grade ${ctx.grade}${ctx.className ? ctx.className : ''}`;
      setGradeLabel(label);
      setAvailableGroups(groups);
      setSelectedGroups(groups);
      setLearners(loadedLearners);
      setWordDraft(WORD_TEMPLATE_PRESETS[0].build(label, groups));
      setDeckDraft(PPTX_TEMPLATE_PRESETS[0].build(label, groups));
    });
    return () => {
      active = false;
    };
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

  const handleAddCustomGroup = () => {
    const trimmed = customGroupInput.trim();
    if (!trimmed || availableGroups.includes(trimmed)) return;
    const nextGroups = [...availableGroups, trimmed];
    setAvailableGroups(nextGroups);
    const nextSelected = [...selectedGroups, trimmed];
    setSelectedGroups(nextSelected);
    setWordDraft((d) => ({ ...d, groups: nextSelected }));
    setDeckDraft((d) => ({ ...d, groups: nextSelected }));
    setCustomGroupInput('');
  };

  const handleGenerateWithGemini = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!geminiPrompt.trim() || generating) return;
    setGenerating(true);
    setStatusMessage(null);

    if (mode === 'docx') {
      const res = await generateWordDraftWithGemini(
        geminiPrompt.trim(),
        gradeLabel,
        selectedGroups,
        learners,
      );
      setWordDraft(res.draft);
      setStatusMessage(
        `Word worksheet generated (${res.mode === 'live' ? 'Live Gemini API' : 'Offline CAPS Mode'} • ${res.redacted} PII scrubbed).`,
      );
    } else {
      const res = await generateDeckDraftWithGemini(
        geminiPrompt.trim(),
        gradeLabel,
        selectedGroups,
        learners,
      );
      setDeckDraft(res.draft);
      setActiveSlideIdx(0);
      setStatusMessage(
        `PowerPoint deck generated (${res.mode === 'live' ? 'Live Gemini API' : 'Offline CAPS Mode'} • ${res.redacted} PII scrubbed).`,
      );
    }
    setGenerating(false);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      if (mode === 'docx') {
        await exportWordDocument(wordDraft);
        setStatusMessage('Exported native Word (.docx) document.');
      } else {
        await exportPowerPointDeck(deckDraft);
        setStatusMessage('Exported native PowerPoint (.pptx) classroom deck.');
      }
    } finally {
      setExporting(false);
    }
  };

  const handleSaveApiKey = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStoredGeminiApiKey(apiKeyDraft);
    setHasLiveKey(Boolean(apiKeyDraft.trim()));
    setKeyModalOpen(false);
  };

  const activeSlide = deckDraft.slides[activeSlideIdx] ?? deckDraft.slides[0];

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Native Word &amp; PowerPoint Studio</h1>
          <p className="page-subtitle">
            Build, edit, and export real Microsoft Word (.docx) worksheets and PowerPoint (.pptx)
            projector decks offline.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
          <div className="studio-mode-tabs" role="tablist" aria-label="Document Studio mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'docx'}
              className={`studio-mode-tab ${mode === 'docx' ? 'studio-mode-tab--active' : ''}`.trim()}
              onClick={() => setMode('docx')}
            >
              <FileText size={15} /> Word (.docx) Builder
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pptx'}
              className={`studio-mode-tab ${mode === 'pptx' ? 'studio-mode-tab--active' : ''}`.trim()}
              onClick={() => setMode('pptx')}
            >
              <Presentation size={15} /> PowerPoint (.pptx) Builder
            </button>
          </div>

          <button
            type="button"
            className="action-btn"
            onClick={() => setKeyModalOpen(true)}
            title="Configure Gemini API Key"
          >
            <KeyRound size={15} /> {hasLiveKey ? 'Gemini Key Set' : 'API Key'}
          </button>

          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={handleExport}
            disabled={exporting}
          >
            <Download size={15} />
            {exporting
              ? 'Exporting…'
              : mode === 'docx'
                ? 'Export .docx'
                : 'Export .pptx'}
          </button>
        </div>
      </div>

      {/* Generate with Gemini Bar */}
      <form className="gemini-generate-bar" onSubmit={handleGenerateWithGemini}>
        <Sparkles size={17} className="accent-secondary" aria-hidden="true" />
        <input
          type="text"
          className="theme-input gemini-generate-input"
          value={geminiPrompt}
          onChange={(e) => setGeminiPrompt(e.target.value)}
          placeholder={
            mode === 'docx'
              ? 'Generate with Gemini: e.g., Grade 2 sh- phonics & Rands/cents worksheet…'
              : 'Generate with Gemini: e.g., Morning Ring deck for counting in 5s & healthy habits…'
          }
          aria-label="Generate document or slide deck with Gemini"
        />
        <button
          type="submit"
          className="action-btn action-btn--primary"
          disabled={!geminiPrompt.trim() || generating}
        >
          <Wand2 size={15} /> {generating ? 'Generating…' : 'Generate with Gemini'}
        </button>
        {statusMessage && (
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--accent-success)', width: '100%' }}>
            {statusMessage}
          </span>
        )}
      </form>

      <div className="doc-studio-grid">
        {/* Left Controls & Section/Slide Editor */}
        <section className="print-controls-panel" aria-label="Template and content editor">
          <div className="control-group">
            <span className="control-label">
              {mode === 'docx' ? 'Word (.docx) Starter Templates' : 'PowerPoint (.pptx) Starter Templates'}
            </span>
            <div className="canva-template-list">
              {mode === 'docx'
                ? WORD_TEMPLATE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={`canva-template-card ${
                        wordDraft.templateId === preset.id ? 'canva-template-card--selected' : ''
                      }`.trim()}
                      onClick={() => setWordDraft(preset.build(gradeLabel, selectedGroups))}
                    >
                      <div className="canva-template-title">
                        <span>{preset.name}</span>
                        <span className="canva-tag">{preset.badge}</span>
                      </div>
                    </button>
                  ))
                : PPTX_TEMPLATE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={`canva-template-card ${
                        deckDraft.templateId === preset.id ? 'canva-template-card--selected' : ''
                      }`.trim()}
                      onClick={() => {
                        setDeckDraft(preset.build(gradeLabel, selectedGroups));
                        setActiveSlideIdx(0);
                      }}
                    >
                      <div className="canva-template-title">
                        <span>{preset.name}</span>
                        <span className="canva-tag">{preset.badge}</span>
                      </div>
                    </button>
                  ))}
            </div>
          </div>

          {/* Ability Group Toggles + Custom Group */}
          <div className="control-group">
            <span className="control-label">Ability Groups</span>
            <div className="toggle-pill-row">
              {availableGroups.map((group) => {
                const active = selectedGroups.includes(group);
                return (
                  <button
                    key={group}
                    type="button"
                    className={`toggle-pill-btn ${active ? 'toggle-pill-btn--active' : ''}`.trim()}
                    onClick={() => toggleGroup(group)}
                  >
                    {group}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.25rem' }}>
              <input
                type="text"
                className="theme-input"
                style={{ flex: 1, padding: '0.38rem 0.6rem', fontSize: '0.8rem' }}
                value={customGroupInput}
                onChange={(e) => setCustomGroupInput(e.target.value)}
                placeholder="Add custom group (e.g., Cheetahs)…"
                aria-label="Add custom ability group"
              />
              <button type="button" className="action-btn" onClick={handleAddCustomGroup}>
                <Plus size={14} /> Add
              </button>
            </div>
          </div>

          {/* Title & Sections / Slides Editor */}
          {mode === 'docx' ? (
            <div className="doc-editor-stack">
              <div className="control-group">
                <label htmlFor="word-title-input" className="control-label">
                  Document Title
                </label>
                <input
                  id="word-title-input"
                  type="text"
                  className="theme-input"
                  value={wordDraft.title}
                  onChange={(e) => setWordDraft({ ...wordDraft, title: e.target.value })}
                />
              </div>

              {wordDraft.sections.map((section, idx) => (
                <div key={section.id} className="doc-section-editor">
                  <div className="doc-section-editor-head">
                    <span className="control-label">Section {idx + 1}</span>
                    {wordDraft.sections.length > 1 && (
                      <button
                        type="button"
                        className="drawer-close-btn"
                        aria-label={`Remove section ${idx + 1}`}
                        onClick={() =>
                          setWordDraft({
                            ...wordDraft,
                            sections: wordDraft.sections.filter((s) => s.id !== section.id),
                          })
                        }
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    className="theme-input"
                    value={section.heading}
                    onChange={(e) =>
                      setWordDraft({
                        ...wordDraft,
                        sections: wordDraft.sections.map((s) =>
                          s.id === section.id ? { ...s, heading: e.target.value } : s,
                        ),
                      })
                    }
                    placeholder="Section heading"
                  />
                  <textarea
                    className="control-textarea"
                    rows={2}
                    value={section.body}
                    onChange={(e) =>
                      setWordDraft({
                        ...wordDraft,
                        sections: wordDraft.sections.map((s) =>
                          s.id === section.id ? { ...s, body: e.target.value } : s,
                        ),
                      })
                    }
                    placeholder="Section instructions…"
                  />
                  <textarea
                    className="control-textarea"
                    rows={3}
                    value={section.bullets.join('\n')}
                    onChange={(e) =>
                      setWordDraft({
                        ...wordDraft,
                        sections: wordDraft.sections.map((s) =>
                          s.id === section.id
                            ? { ...s, bullets: e.target.value.split('\n') }
                            : s,
                        ),
                      })
                    }
                    placeholder="One bullet item per line…"
                  />
                </div>
              ))}

              <button
                type="button"
                className="action-btn"
                onClick={() =>
                  setWordDraft({
                    ...wordDraft,
                    sections: [
                      ...wordDraft.sections,
                      {
                        id: `sec-${Date.now()}`,
                        heading: `${wordDraft.sections.length + 1}. New Activity Section`,
                        body: 'Write learner instructions here.',
                        bullets: ['Activity item 1', 'Activity item 2'],
                      },
                    ],
                  })
                }
              >
                <Plus size={14} /> Add Section
              </button>
            </div>
          ) : (
            <div className="doc-editor-stack">
              <div className="control-group">
                <label htmlFor="deck-title-input" className="control-label">
                  Deck Title
                </label>
                <input
                  id="deck-title-input"
                  type="text"
                  className="theme-input"
                  value={deckDraft.title}
                  onChange={(e) => setDeckDraft({ ...deckDraft, title: e.target.value })}
                />
              </div>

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
                    Slide {idx + 1}
                  </button>
                ))}
                <button
                  type="button"
                  className="toggle-pill-btn"
                  onClick={() => {
                    const nextSlides = [
                      ...deckDraft.slides,
                      {
                        id: `sl-${Date.now()}`,
                        title: `Slide ${deckDraft.slides.length + 1} Title`,
                        subtitle: 'Classroom Activity',
                        bullets: ['Prompt 1', 'Prompt 2'],
                        notes: 'Teacher speaker notes',
                      },
                    ];
                    setDeckDraft({ ...deckDraft, slides: nextSlides });
                    setActiveSlideIdx(nextSlides.length - 1);
                  }}
                >
                  + Slide
                </button>
              </div>

              {activeSlide && (
                <div className="doc-section-editor">
                  <div className="doc-section-editor-head">
                    <span className="control-label">Edit Slide {activeSlideIdx + 1}</span>
                    {deckDraft.slides.length > 1 && (
                      <button
                        type="button"
                        className="drawer-close-btn"
                        aria-label="Delete slide"
                        onClick={() => {
                          const next = deckDraft.slides.filter((s) => s.id !== activeSlide.id);
                          setDeckDraft({ ...deckDraft, slides: next });
                          setActiveSlideIdx(Math.max(0, activeSlideIdx - 1));
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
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
                    placeholder="Slide title"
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
                    placeholder="One bullet per line…"
                  />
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
                    placeholder="Teacher speaker notes"
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Live Preview */}
        <section className="a4-preview-stage" aria-label="Live document preview">
          <div className="a4-stage-bar">
            <span>
              {mode === 'docx'
                ? 'Live Word (.docx) Document Preview'
                : `Live 16:9 PowerPoint (.pptx) Preview — Slide ${activeSlideIdx + 1} of ${deckDraft.slides.length}`}
            </span>
            <span>Groups: {selectedGroups.join(' • ')}</span>
          </div>

          {mode === 'docx' ? (
            <div className="a4-sheet">
              <div className="a4-header">
                <div>
                  <h2>{wordDraft.title}</h2>
                  <p>{wordDraft.subtitle}</p>
                </div>
                <span className="count-chip">.DOCX</span>
              </div>

              <div className="a4-learner-fields">
                <div className="a4-field-line">Name:</div>
                <div className="a4-field-line">Class: {wordDraft.gradeLabel}</div>
                <div className="a4-field-line">Groups: {wordDraft.groups.join(', ')}</div>
              </div>

              {wordDraft.sections.map((section) => (
                <div key={section.id} className="a4-section">
                  <h3 className="a4-section-title">{section.heading}</h3>
                  {section.body && (
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {section.body}
                    </p>
                  )}
                  <ul className="focus-bullet-list">
                    {section.bullets
                      .filter((b) => b.trim())
                      .map((bullet, idx) => (
                        <li key={`${section.id}-b-${idx}`}>{bullet}</li>
                      ))}
                  </ul>
                </div>
              ))}

              <div className="a4-footer">
                <span>{wordDraft.footerNote}</span>
                <span>Native Word Export Ready</span>
              </div>
            </div>
          ) : (
            activeSlide && (
              <div className="slide-preview-card">
                <div className="slide-preview-topbar">
                  <strong style={{ fontSize: '1.1rem' }}>{activeSlide.title}</strong>
                  <span className="count-chip">
                    Slide {activeSlideIdx + 1} / {deckDraft.slides.length}
                  </span>
                </div>
                <div className="slide-preview-body">
                  {activeSlide.subtitle && (
                    <div
                      style={{
                        fontSize: '0.92rem',
                        fontWeight: 700,
                        color: 'var(--accent-secondary)',
                      }}
                    >
                      {activeSlide.subtitle}
                    </div>
                  )}
                  <ul
                    className="focus-bullet-list"
                    style={{ fontSize: '0.98rem', gap: '0.6rem', color: 'var(--text-primary)' }}
                  >
                    {activeSlide.bullets
                      .filter((b) => b.trim())
                      .map((bullet, idx) => (
                        <li key={`sl-b-${idx}`}>{bullet}</li>
                      ))}
                  </ul>
                </div>
                <div className="slide-preview-notes">
                  <strong>Teacher Notes:</strong> {activeSlide.notes || 'None'}
                </div>
              </div>
            )
          )}
        </section>
      </div>

      {/* Gemini API Key Settings Modal */}
      {keyModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gemini-key-modal-title"
          onClick={() => setKeyModalOpen(false)}
        >
          <div className="modal-panel" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 id="gemini-key-modal-title" style={{ margin: 0, fontSize: '1rem' }}>
                  Gemini API Key Settings
                </h2>
                <p className="page-subtitle">
                  Stored locally on this device. Leave blank to use Offline Foundation Phase CAPS
                  mode.
                </p>
              </div>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setKeyModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveApiKey}>
              <div className="modal-body">
                <label htmlFor="doc-studio-api-key" className="control-label">
                  Gemini API Key (Optional)
                </label>
                <input
                  id="doc-studio-api-key"
                  type="password"
                  className="theme-input"
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder="AIza…"
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="action-btn" onClick={() => setKeyModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="action-btn action-btn--primary">
                  Save Local Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
