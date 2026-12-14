import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Palette,
  Redo2,
  RectangleHorizontal,
  RectangleVertical,
  Strikethrough,
  Table as TableIcon,
  Underline,
  Undo2,
} from 'lucide-react';
import type { PageOrientationMode, WordStudioDraft } from '../../services/docsSlidesService';

export interface WordEditorHandle {
  getSelectedText: () => string;
  replaceSelectionOrAppend: (text: string) => void;
  setHtmlContent: (html: string) => void;
}

interface WordEditorPanelProps {
  draft: WordStudioDraft;
  schoolFontName?: string;
  onChange: (patch: Partial<WordStudioDraft>) => void;
  onSelectionChange?: (selectedText: string) => void;
}

const FONT_SIZES = [
  { label: '10 pt', execSize: '2' },
  { label: '12 pt', execSize: '3' },
  { label: '14 pt', execSize: '4' },
  { label: '18 pt', execSize: '5' },
  { label: '24 pt', execSize: '6' },
  { label: '32 pt', execSize: '7' },
];

export const WordEditorPanel = forwardRef<WordEditorHandle, WordEditorPanelProps>(
  function WordEditorPanel({ draft, schoolFontName, onChange, onSelectionChange }, ref) {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const savedRangeRef = useRef<Range | null>(null);
    const lastSyncedDraftIdRef = useRef<string>('');
    const lastExternalHtmlRef = useRef<string>('');

    // Sync innerHTML only when switching drafts or when AI replaces the whole document
    useEffect(() => {
      const el = editorRef.current;
      if (!el) return;
      if (draft.id !== lastSyncedDraftIdRef.current || draft.html !== lastExternalHtmlRef.current) {
        if (el.innerHTML !== draft.html) {
          el.innerHTML = draft.html;
        }
        lastSyncedDraftIdRef.current = draft.id;
        lastExternalHtmlRef.current = draft.html;
      }
    }, [draft.id, draft.html]);

    const emitHtml = () => {
      const el = editorRef.current;
      if (!el) return;
      const html = el.innerHTML;
      lastExternalHtmlRef.current = html;
      onChange({ html });
    };

    const captureSelection = () => {
      const sel = window.getSelection();
      const el = editorRef.current;
      if (!sel || !el || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      if (el.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
        onSelectionChange?.(sel.toString());
      }
    };

    const restoreSelection = () => {
      const el = editorRef.current;
      if (!el) return;
      el.focus();
      if (savedRangeRef.current) {
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(savedRangeRef.current);
        }
      }
    };

    useImperativeHandle(ref, () => ({
      getSelectedText: () => {
        const sel = window.getSelection();
        const el = editorRef.current;
        if (sel && el && sel.rangeCount > 0 && el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
          return sel.toString();
        }
        return savedRangeRef.current ? savedRangeRef.current.toString() : '';
      },
      replaceSelectionOrAppend: (text: string) => {
        const el = editorRef.current;
        if (!el) return;
        restoreSelection();
        if (savedRangeRef.current && savedRangeRef.current.toString().trim().length > 0) {
          document.execCommand('insertText', false, text);
        } else {
          const p = document.createElement('p');
          p.textContent = text;
          el.appendChild(p);
        }
        emitHtml();
      },
      setHtmlContent: (html: string) => {
        const el = editorRef.current;
        if (el) {
          el.innerHTML = html;
        }
        lastExternalHtmlRef.current = html;
        onChange({ html });
      },
    }));

    const exec = (command: string, value?: string) => {
      restoreSelection();
      document.execCommand(command, false, value);
      emitHtml();
    };

    const handleInsertTable = () => {
      restoreSelection();
      const tableHtml =
        '<table><tbody>' +
        '<tr><th>Column 1</th><th>Column 2</th><th>Column 3</th></tr>' +
        '<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>' +
        '<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>' +
        '</tbody></table><p><br></p>';
      document.execCommand('insertHTML', false, tableHtml);
      emitHtml();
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
      'Georgia',
    ];

    const handleOrientation = (orientation: PageOrientationMode) => {
      onChange({ orientation, twoUpA5: false });
    };

    return (
      <div className="ds-word-shell">
        {/* Rich Formatting & Staffroom Print Toolbar */}
        <div className="ds-toolbar" role="toolbar" aria-label="Word formatting toolbar">
          {/* Row 1: History, Style, Font, Size, Inline Marks */}
          <div className="ds-toolbar-row">
            <div className="ds-tool-group">
              <button
                type="button"
                className="ds-icon-btn"
                title="Undo"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('undo')}
              >
                <Undo2 size={15} />
              </button>
              <button
                type="button"
                className="ds-icon-btn"
                title="Redo"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('redo')}
              >
                <Redo2 size={15} />
              </button>
            </div>

            <div className="ds-tool-group">
              <select
                className="ds-select"
                aria-label="Paragraph style"
                defaultValue="P"
                onChange={(e) => {
                  exec('formatBlock', e.target.value);
                  e.target.value = 'P';
                }}
              >
                <option value="P">Normal Text</option>
                <option value="H1">Heading 1</option>
                <option value="H2">Heading 2</option>
                <option value="H3">Heading 3</option>
              </select>

              <select
                className="ds-select"
                aria-label="Font family"
                value={draft.fontFamily}
                onChange={(e) => {
                  const nextFont = e.target.value;
                  onChange({ fontFamily: nextFont });
                  if (savedRangeRef.current && savedRangeRef.current.toString().length > 0) {
                    exec('fontName', nextFont);
                  }
                }}
              >
                {fontOptions.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              <select
                className="ds-select"
                aria-label="Font size"
                defaultValue="3"
                onChange={(e) => exec('fontSize', e.target.value)}
              >
                {FONT_SIZES.map((s) => (
                  <option key={s.execSize} value={s.execSize}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ds-tool-group">
              <button
                type="button"
                className="ds-icon-btn"
                title="Bold"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('bold')}
              >
                <Bold size={15} />
              </button>
              <button
                type="button"
                className="ds-icon-btn"
                title="Italic"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('italic')}
              >
                <Italic size={15} />
              </button>
              <button
                type="button"
                className="ds-icon-btn"
                title="Underline"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('underline')}
              >
                <Underline size={15} />
              </button>
              <button
                type="button"
                className="ds-icon-btn"
                title="Strikethrough"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('strikeThrough')}
              >
                <Strikethrough size={15} />
              </button>
            </div>

            <div className="ds-tool-group">
              <label className="ds-color-btn" title="Text colour">
                <Palette size={14} />
                <input
                  type="color"
                  defaultValue="#0F172A"
                  aria-label="Text colour"
                  onChange={(e) => exec('foreColor', e.target.value)}
                />
              </label>
              <label className="ds-color-btn" title="Text highlight colour">
                <Highlighter size={14} />
                <input
                  type="color"
                  defaultValue="#FEF08A"
                  aria-label="Highlight colour"
                  onChange={(e) => exec('hiliteColor', e.target.value)}
                />
              </label>
            </div>

            <div className="ds-tool-group">
              <button
                type="button"
                className="ds-icon-btn"
                title="Align Left"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('justifyLeft')}
              >
                <AlignLeft size={15} />
              </button>
              <button
                type="button"
                className="ds-icon-btn"
                title="Align Center"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('justifyCenter')}
              >
                <AlignCenter size={15} />
              </button>
              <button
                type="button"
                className="ds-icon-btn"
                title="Align Right"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('justifyRight')}
              >
                <AlignRight size={15} />
              </button>
              <button
                type="button"
                className="ds-icon-btn"
                title="Justify"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('justifyFull')}
              >
                <AlignJustify size={15} />
              </button>
            </div>

            <div className="ds-tool-group">
              <button
                type="button"
                className="ds-icon-btn"
                title="Bullet List"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('insertUnorderedList')}
              >
                <List size={15} />
              </button>
              <button
                type="button"
                className="ds-icon-btn"
                title="Numbered List"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('insertOrderedList')}
              >
                <ListOrdered size={15} />
              </button>
              <button
                type="button"
                className="ds-icon-btn"
                title="Insert 3×3 Table"
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleInsertTable}
              >
                <TableIcon size={15} />
              </button>
            </div>
          </div>

          {/* Row 2: Page Orientation + Staffroom Print Controls */}
          <div className="ds-toolbar-row ds-toolbar-row--sub">
            <div className="ds-tool-group" role="group" aria-label="Page orientation">
              <button
                type="button"
                className={`ds-chip-btn ${
                  draft.orientation === 'portrait' && !draft.twoUpA5 ? 'ds-chip-btn--active' : ''
                }`.trim()}
                onClick={() => handleOrientation('portrait')}
              >
                <RectangleVertical size={13} /> Portrait
              </button>
              <button
                type="button"
                className={`ds-chip-btn ${
                  draft.orientation === 'landscape' && !draft.twoUpA5 ? 'ds-chip-btn--active' : ''
                }`.trim()}
                onClick={() => handleOrientation('landscape')}
              >
                <RectangleHorizontal size={13} /> Landscape
              </button>
            </div>

            <div className="ds-tool-group">
              <label className="ds-inline-check">
                <input
                  type="checkbox"
                  checked={draft.ecoInkMode}
                  onChange={(e) => onChange({ ecoInkMode: e.target.checked })}
                />
                <span>Eco-Ink B&amp;W Copier Mode</span>
              </label>

              <label className="ds-inline-check">
                <input
                  type="checkbox"
                  checked={draft.twoUpA5}
                  onChange={(e) => onChange({ twoUpA5: e.target.checked })}
                />
                <span>2-Up A5 Half-Page (Landscape A4)</span>
              </label>
            </div>
          </div>
        </div>

        {/* Realistic Paper Page Canvas */}
        <div className="ds-paper-stage">
          {draft.twoUpA5 && (
            <div className="ds-stage-hint">
              2-Up A5 Half-Page enabled: edit one half below — exporting to <strong>.docx</strong>{' '}
              automatically duplicates it side-by-side on Landscape A4 with a centre cut line.
            </div>
          )}

          <div
            className={`ds-paper-page ${
              draft.twoUpA5
                ? 'ds-paper-page--a5'
                : draft.orientation === 'landscape'
                  ? 'ds-paper-page--landscape'
                  : 'ds-paper-page--portrait'
            } ${draft.ecoInkMode ? 'ds-paper-page--eco' : ''}`.trim()}
            style={{
              fontFamily: `'${draft.fontFamily}', "Teachers Pet", "ABC Junior Typing", "Century Gothic", sans-serif`,
            }}
          >
            <div
              ref={editorRef}
              className="ds-rich-editor"
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-multiline="true"
              aria-label="Word document editor canvas"
              onInput={emitHtml}
              onMouseUp={captureSelection}
              onKeyUp={captureSelection}
            />
          </div>
        </div>
      </div>
    );
  },
);
