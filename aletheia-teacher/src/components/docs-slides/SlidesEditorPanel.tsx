import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  Image as ImageIcon,
  Maximize2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  STUDIO_SLIDE_LAYOUT_LABELS,
  createStudioSlide,
  type SlidesStudioDraft,
  type StudioSlide,
  type StudioSlideLayout,
} from '../../services/docsSlidesService';
import type { FoundationGrade } from '../../types/teacher';

interface SlidesEditorPanelProps {
  draft: SlidesStudioDraft;
  activeSlideIdx: number;
  grade: FoundationGrade;
  term: 1 | 2 | 3 | 4;
  schoolFontName?: string;
  presenting: boolean;
  onSelectSlide: (idx: number) => void;
  onChangeDraft: (patch: Partial<SlidesStudioDraft>) => void;
  onStopPresenting: () => void;
}

const ACCENT_SWATCHES = [
  { label: 'Cyan', hex: '0284C7' },
  { label: 'Violet', hex: 'A21CAF' },
  { label: 'Green', hex: '15803D' },
  { label: 'Coral', hex: 'EA580C' },
  { label: 'Slate', hex: '0F172A' },
];

const BG_SWATCHES = [
  { label: 'Soft Slate', hex: 'F4F7FB' },
  { label: 'Warm Cream', hex: 'FEF9EF' },
  { label: 'Mint Tint', hex: 'ECFDF5' },
  { label: 'Pure White', hex: 'FFFFFF' },
  { label: 'Dark Board', hex: '0F172A' },
];

export function SlidesEditorPanel({
  draft,
  activeSlideIdx,
  grade,
  term,
  schoolFontName,
  presenting,
  onSelectSlide,
  onChangeDraft,
  onStopPresenting,
}: SlidesEditorPanelProps) {
  const [newLayout, setNewLayout] = useState<StudioSlideLayout>('phonics');
  const safeIdx = Math.min(activeSlideIdx, Math.max(0, draft.slides.length - 1));
  const activeSlide = draft.slides[safeIdx];

  // Keyboard navigation during fullscreen classroom presentation
  useEffect(() => {
    if (!presenting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onStopPresenting();
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        onSelectSlide(Math.min(draft.slides.length - 1, safeIdx + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        onSelectSlide(Math.max(0, safeIdx - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presenting, draft.slides.length, safeIdx, onSelectSlide, onStopPresenting]);

  const updateSlide = (patch: Partial<StudioSlide>) => {
    if (!activeSlide) return;
    onChangeDraft({
      slides: draft.slides.map((s) => (s.id === activeSlide.id ? { ...s, ...patch } : s)),
    });
  };

  const handleAddSlide = () => {
    const created = createStudioSlide(newLayout, grade, term);
    const next = [...draft.slides, created];
    onChangeDraft({ slides: next });
    onSelectSlide(next.length - 1);
  };

  const handleDuplicate = (idx: number) => {
    const src = draft.slides[idx];
    if (!src) return;
    const clone: StudioSlide = {
      ...structuredClone(src),
      id: `sl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    const next = [...draft.slides];
    next.splice(idx + 1, 0, clone);
    onChangeDraft({ slides: next });
    onSelectSlide(idx + 1);
  };

  const handleMove = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= draft.slides.length) return;
    const next = [...draft.slides];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChangeDraft({ slides: next });
    onSelectSlide(target);
  };

  const handleDelete = (idx: number) => {
    if (draft.slides.length <= 1) return;
    const next = draft.slides.filter((_, i) => i !== idx);
    onChangeDraft({ slides: next });
    onSelectSlide(Math.max(0, idx - 1));
  };

  const fontOptions = [
    'Teachers Pet',
    'ABC Junior Typing',
    'Century Gothic',
    'Comic Neue',
    ...(schoolFontName &&
    !['Teachers Pet', 'ABC Junior Typing', 'Century Gothic', 'Comic Neue'].includes(schoolFontName)
      ? [schoolFontName]
      : []),
    'Arial',
    'Calibri',
  ];

  const renderSlideVisual = (slide: StudioSlide, isFullscreen = false) => {
    const accent = `#${slide.accentHex.replace('#', '')}`;
    const bg = `#${slide.bgHex.replace('#', '')}`;
    const fg = `#${slide.textHex.replace('#', '')}`;
    const isDarkBg = slide.bgHex.toUpperCase() === '0F172A';
    const cardBg = isDarkBg ? '#1E293B' : '#FFFFFF';
    const cleanItems = slide.items.filter((i) => i.trim());

    return (
      <div
        className={`ds-slide-canvas ${isFullscreen ? 'ds-slide-canvas--fullscreen' : ''}`.trim()}
        style={{
          backgroundColor: bg,
          color: fg,
          fontFamily: `'${draft.fontFamily}', "Teachers Pet", "ABC Junior Typing", "Century Gothic", sans-serif`,
        }}
      >
        <div
          className="ds-slide-band"
          style={{
            backgroundColor: slide.layout === 'title' ? accent : isDarkBg ? '#1E293B' : '#E2E8F0',
            borderBottom: `3px solid ${accent}`,
          }}
        >
          {slide.layout !== 'title' && (
            <>
              <span className="ds-slide-band-title" style={{ color: fg }}>
                {slide.title || 'Untitled Slide'}
              </span>
              <span className="ds-slide-band-num" style={{ color: accent }}>
                {safeIdx + 1} / {draft.slides.length}
              </span>
            </>
          )}
        </div>

        <div className="ds-slide-body">
          {slide.layout === 'title' ? (
            <div className="ds-slide-title-layout">
              <h2 className="ds-slide-hero-title" style={{ color: fg }}>
                {slide.title || 'Lesson Title'}
              </h2>
              {slide.subtitle && (
                <p className="ds-slide-hero-sub" style={{ color: accent }}>
                  {slide.subtitle}
                </p>
              )}
              {cleanItems.length > 0 && (
                <ul className="ds-slide-bullets" style={{ color: fg }}>
                  {cleanItems.map((it, i) => (
                    <li key={i}>{it}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <>
              {slide.subtitle && (
                <div className="ds-slide-subtitle" style={{ color: accent }}>
                  {slide.subtitle}
                </div>
              )}

              {slide.layout === 'phonics' || slide.layout === 'sight-words' ? (
                <div className="ds-slide-phonics-grid">
                  {cleanItems.slice(0, 6).map((word, i) => (
                    <div
                      key={i}
                      className="ds-slide-card-tile"
                      style={{
                        backgroundColor: cardBg,
                        borderColor: accent,
                        color: fg,
                      }}
                    >
                      {word}
                    </div>
                  ))}
                </div>
              ) : slide.layout === 'two-column' ? (
                <div className="ds-slide-two-col">
                  <div className="ds-slide-col">
                    <div
                      className="ds-slide-picture-box"
                      style={{
                        backgroundColor: cardBg,
                        borderColor: accent,
                        color: accent,
                      }}
                    >
                      <ImageIcon size={24} />
                      <span>{slide.pictureCue || 'Classroom Picture / Visual Prompt'}</span>
                    </div>
                    {cleanItems.length > 0 && (
                      <ul className="ds-slide-bullets" style={{ color: fg }}>
                        {cleanItems.map((it, i) => (
                          <li key={i}>{it}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="ds-slide-col">
                    <ul className="ds-slide-bullets ds-slide-bullets--large" style={{ color: fg }}>
                      {slide.rightItems.filter((r) => r.trim()).map((it, i) => (
                        <li key={i}>{it}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : slide.layout === 'maths' ? (
                <div className="ds-slide-maths-grid">
                  {cleanItems.slice(0, 6).map((item, i) => (
                    <div
                      key={i}
                      className="ds-slide-maths-tile"
                      style={{
                        backgroundColor: cardBg,
                        borderColor: accent,
                        color: fg,
                      }}
                    >
                      {item}
                    </div>
                  ))}
                </div>
              ) : (
                <ul className="ds-slide-bullets ds-slide-bullets--large" style={{ color: fg }}>
                  {cleanItems.map((it, i) => (
                    <li key={i}>{it}</li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="ds-slides-layout">
      {/* Left Slide Sorter Strip */}
      <aside className="ds-slide-sorter" aria-label="Slide sorter">
        <div className="ds-sorter-add">
          <select
            className="ds-select"
            style={{ width: '100%' }}
            value={newLayout}
            onChange={(e) => setNewLayout(e.target.value as StudioSlideLayout)}
            aria-label="New slide layout"
          >
            {(Object.keys(STUDIO_SLIDE_LAYOUT_LABELS) as StudioSlideLayout[]).map((key) => (
              <option key={key} value={key}>
                {STUDIO_SLIDE_LAYOUT_LABELS[key]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="action-btn action-btn--primary"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={handleAddSlide}
          >
            <Plus size={14} /> Add Slide
          </button>
        </div>

        <div className="ds-sorter-list">
          {draft.slides.map((sl, idx) => (
            <div
              key={sl.id}
              className={`ds-thumb-card ${idx === safeIdx ? 'ds-thumb-card--active' : ''}`.trim()}
              onClick={() => onSelectSlide(idx)}
            >
              <div className="ds-thumb-head">
                <span className="ds-thumb-num">{idx + 1}</span>
                <span className="ds-thumb-layout">{STUDIO_SLIDE_LAYOUT_LABELS[sl.layout]}</span>
              </div>
              <div
                className="ds-thumb-preview"
                style={{
                  borderTop: `3px solid #${sl.accentHex.replace('#', '')}`,
                  backgroundColor: `#${sl.bgHex.replace('#', '')}`,
                  color: `#${sl.textHex.replace('#', '')}`,
                }}
              >
                <strong>{sl.title || 'Untitled'}</strong>
              </div>
              <div className="ds-thumb-actions" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="ds-mini-btn"
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  title="Move up"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  className="ds-mini-btn"
                  disabled={idx === draft.slides.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  title="Move down"
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  className="ds-mini-btn"
                  onClick={() => handleDuplicate(idx)}
                  title="Duplicate slide"
                >
                  <Copy size={12} />
                </button>
                {draft.slides.length > 1 && (
                  <button
                    type="button"
                    className="ds-mini-btn"
                    onClick={() => handleDelete(idx)}
                    title="Delete slide"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Center Slide Canvas + Inline Property Controls */}
      {activeSlide && (
        <div className="ds-slide-stage">
          {/* Style Toolbar */}
          <div className="ds-toolbar ds-toolbar--compact">
            <div className="ds-toolbar-row">
              <select
                className="ds-select"
                aria-label="Slide layout"
                value={activeSlide.layout}
                onChange={(e) => updateSlide({ layout: e.target.value as StudioSlideLayout })}
              >
                {(Object.keys(STUDIO_SLIDE_LAYOUT_LABELS) as StudioSlideLayout[]).map((key) => (
                  <option key={key} value={key}>
                    {STUDIO_SLIDE_LAYOUT_LABELS[key]}
                  </option>
                ))}
              </select>

              <select
                className="ds-select"
                aria-label="Deck font"
                value={draft.fontFamily}
                onChange={(e) => onChangeDraft({ fontFamily: e.target.value })}
              >
                {fontOptions.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              <div className="ds-swatch-group" title="Accent colour">
                <span className="ds-swatch-label">Accent:</span>
                {ACCENT_SWATCHES.map((s) => (
                  <button
                    key={s.hex}
                    type="button"
                    aria-label={`Accent ${s.label}`}
                    className={`ds-swatch ${activeSlide.accentHex === s.hex ? 'ds-swatch--active' : ''}`.trim()}
                    style={{ backgroundColor: `#${s.hex}` }}
                    onClick={() => updateSlide({ accentHex: s.hex })}
                  />
                ))}
              </div>

              <div className="ds-swatch-group" title="Slide background">
                <span className="ds-swatch-label">Bg:</span>
                {BG_SWATCHES.map((s) => (
                  <button
                    key={s.hex}
                    type="button"
                    aria-label={`Background ${s.label}`}
                    className={`ds-swatch ${activeSlide.bgHex === s.hex ? 'ds-swatch--active' : ''}`.trim()}
                    style={{ backgroundColor: `#${s.hex}` }}
                    onClick={() =>
                      updateSlide({
                        bgHex: s.hex,
                        textHex: s.hex === '0F172A' ? 'F8FAFC' : '0F172A',
                      })
                    }
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 16:9 Live Visual Canvas */}
          <div className="ds-slide-canvas-frame">{renderSlideVisual(activeSlide, false)}</div>

          {/* Inline Slide Content Fields */}
          <div className="ds-slide-fields">
            <div className="ds-slide-field-row">
              <div className="control-group" style={{ flex: 1 }}>
                <label className="control-label" htmlFor="ds-slide-title">
                  Slide Heading
                </label>
                <input
                  id="ds-slide-title"
                  type="text"
                  className="theme-input"
                  value={activeSlide.title}
                  onChange={(e) => updateSlide({ title: e.target.value })}
                />
              </div>

              <div className="control-group" style={{ flex: 1 }}>
                <label className="control-label" htmlFor="ds-slide-subtitle">
                  Subtitle / CAPS Cue
                </label>
                <input
                  id="ds-slide-subtitle"
                  type="text"
                  className="theme-input"
                  value={activeSlide.subtitle}
                  onChange={(e) => updateSlide({ subtitle: e.target.value })}
                />
              </div>
            </div>

            {activeSlide.layout === 'two-column' && (
              <div className="control-group">
                <label className="control-label" htmlFor="ds-slide-pic">
                  Left Column Picture / Visual Cue
                </label>
                <input
                  id="ds-slide-pic"
                  type="text"
                  className="theme-input"
                  value={activeSlide.pictureCue}
                  onChange={(e) => updateSlide({ pictureCue: e.target.value })}
                  placeholder="Describe or label the picture flashcard for learners…"
                />
              </div>
            )}

            <div className="ds-slide-field-row">
              <div className="control-group" style={{ flex: 1 }}>
                <label className="control-label" htmlFor="ds-slide-items">
                  {activeSlide.layout === 'phonics' || activeSlide.layout === 'sight-words'
                    ? 'Flashcard / Sight Words (one per line, up to 6)'
                    : activeSlide.layout === 'maths'
                      ? 'Mental Maths Prompts (one per line, up to 6)'
                      : activeSlide.layout === 'two-column'
                        ? 'Left Column Points (one per line)'
                        : 'Slide Bullet Points (one per line)'}
                </label>
                <textarea
                  id="ds-slide-items"
                  rows={4}
                  className="control-textarea"
                  value={activeSlide.items.join('\n')}
                  onChange={(e) => updateSlide({ items: e.target.value.split('\n') })}
                />
              </div>

              {activeSlide.layout === 'two-column' && (
                <div className="control-group" style={{ flex: 1 }}>
                  <label className="control-label" htmlFor="ds-slide-right">
                    Right Column Words / Points (one per line)
                  </label>
                  <textarea
                    id="ds-slide-right"
                    rows={4}
                    className="control-textarea"
                    value={activeSlide.rightItems.join('\n')}
                    onChange={(e) => updateSlide({ rightItems: e.target.value.split('\n') })}
                  />
                </div>
              )}
            </div>

            <div className="control-group">
              <label className="control-label" htmlFor="ds-slide-notes">
                Teacher Speaker Notes
              </label>
              <input
                id="ds-slide-notes"
                type="text"
                className="theme-input"
                value={activeSlide.notes}
                onChange={(e) => updateSlide({ notes: e.target.value })}
                placeholder="Notes shown in PowerPoint presenter view…"
              />
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Classroom Presentation Overlay */}
      {presenting && activeSlide && (
        <div
          className="ds-present-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Classroom Fullscreen Presentation"
        >
          <div className="ds-present-stage">{renderSlideVisual(activeSlide, true)}</div>
          <div className="ds-present-bar">
            <span className="ds-present-meta">
              <Maximize2 size={14} /> {draft.title} — Slide {safeIdx + 1} of {draft.slides.length}
            </span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                type="button"
                className="action-btn"
                disabled={safeIdx === 0}
                onClick={() => onSelectSlide(Math.max(0, safeIdx - 1))}
              >
                <ChevronLeft size={15} /> Prev
              </button>
              <button
                type="button"
                className="action-btn"
                disabled={safeIdx >= draft.slides.length - 1}
                onClick={() => onSelectSlide(Math.min(draft.slides.length - 1, safeIdx + 1))}
              >
                Next <ChevronRight size={15} />
              </button>
              <button
                type="button"
                className="action-btn action-btn--primary"
                onClick={onStopPresenting}
              >
                <X size={15} /> Exit (Esc)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
