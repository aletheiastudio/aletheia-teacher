import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import PptxGenJS from 'pptxgenjs';
import { getGradeCapsBundle } from '../data/capsCurriculum';
import {
  generateAiText,
  getActiveProviderLabel,
  isAiConfigured,
} from './geminiAssistant';
import {
  DEFAULT_SINGLE_STOREY_FONT,
  buildBilingualWordPairs,
  translateFoundationWord,
} from './officeGenerator';
import type { FoundationGrade, Learner } from '../types/teacher';

/* ==========================================================================
   Types & Constants
   ========================================================================== */

export type PageOrientationMode = 'portrait' | 'landscape';

export type StudioSlideLayout =
  | 'title'
  | 'phonics'
  | 'sight-words'
  | 'two-column'
  | 'maths'
  | 'blank';

export const STUDIO_SLIDE_LAYOUT_LABELS: Record<StudioSlideLayout, string> = {
  title: 'Title Slide',
  phonics: 'Jolly Phonics Sound',
  'sight-words': 'Sight Words',
  'two-column': '2-Column Picture & Word',
  maths: 'Mental Maths Warm-Up',
  blank: 'Blank Slide',
};

export interface StudioSlide {
  id: string;
  layout: StudioSlideLayout;
  title: string;
  subtitle: string;
  items: string[];
  rightItems: string[];
  pictureCue: string;
  accentHex: string;
  bgHex: string;
  textHex: string;
  notes: string;
}

export interface WordStudioDraft {
  id: string;
  kind: 'word';
  title: string;
  grade: FoundationGrade;
  orientation: PageOrientationMode;
  ecoInkMode: boolean;
  twoUpA5: boolean;
  fontFamily: string;
  html: string;
  updatedAt: string;
}

export interface SlidesStudioDraft {
  id: string;
  kind: 'slides';
  title: string;
  grade: FoundationGrade;
  fontFamily: string;
  slides: StudioSlide[];
  updatedAt: string;
}

export type StudioDraft = WordStudioDraft | SlidesStudioDraft;

const DRAFTS_STORAGE_KEY = 'aletheia-docs-slides-drafts-v1';

/* ==========================================================================
   Saved Drafts Local Persistence
   ========================================================================== */

export function loadSavedDrafts(): StudioDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StudioDraft[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedDrafts(drafts: StudioDraft[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    // ignore storage quota errors
  }
}

export function upsertSavedDraft(draft: StudioDraft): StudioDraft[] {
  const existing = loadSavedDrafts();
  const stamped: StudioDraft = {
    ...draft,
    updatedAt: new Date().toISOString(),
  };
  const idx = existing.findIndex((d) => d.id === stamped.id);
  const next =
    idx >= 0
      ? [stamped, ...existing.filter((d) => d.id !== stamped.id)]
      : [stamped, ...existing];
  persistSavedDrafts(next);
  return next;
}

export function duplicateSavedDraft(draftId: string): {
  drafts: StudioDraft[];
  copy: StudioDraft | null;
} {
  const existing = loadSavedDrafts();
  const source = existing.find((d) => d.id === draftId);
  if (!source) return { drafts: existing, copy: null };
  const copy: StudioDraft = {
    ...structuredClone(source),
    id: `${source.kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `${source.title} (Copy)`,
    updatedAt: new Date().toISOString(),
  };
  const next = [copy, ...existing];
  persistSavedDrafts(next);
  return { drafts: next, copy };
}

export function deleteSavedDraft(draftId: string): StudioDraft[] {
  const next = loadSavedDrafts().filter((d) => d.id !== draftId);
  persistSavedDrafts(next);
  return next;
}

/* ==========================================================================
   Starter Templates (Word HTML & PowerPoint Slides)
   ========================================================================== */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createStarterWordDraft(params: {
  grade: FoundationGrade;
  term: 1 | 2 | 3 | 4;
  schoolName: string;
  hl: string;
  fal: string;
  fontFamily: string;
}): WordStudioDraft {
  const { grade, term, schoolName, hl, fal, fontFamily } = params;
  const bundle = getGradeCapsBundle(grade, term);
  const hlSub = bundle.plan.subjects.homeLanguage;
  const drill = bundle.mathsDrillSamples[0];
  const phonics = (hlSub.phonicsFocus ?? ['ship', 'shop', 'shell', 'fish']).slice(0, 6);
  const sight = (hlSub.sightWords ?? ['the', 'and', 'look', 'with']).slice(0, 6);
  const maths = (drill?.items ?? ['R2 + R1 = ___', 'R5 + R2 = ___', '10 + 5 = ___', '20 - 4 = ___']).slice(0, 4);

  const html = [
    `<h1 style="text-align: center;">${escapeHtml(schoolName || 'Foundation Phase Primary School')}</h1>`,
    `<p style="text-align: center;"><strong>Grade ${grade} • Term ${term} CAPS Worksheet</strong> (${escapeHtml(hl)} / ${escapeHtml(fal)})</p>`,
    `<p><strong>Name:</strong> ______________________________ &nbsp;&nbsp;&nbsp; <strong>Date:</strong> ___________________</p>`,
    `<h2>1. Weekly Phonics &amp; Sight Words (${escapeHtml(hl)})</h2>`,
    `<p>${escapeHtml(hlSub.focusAreas[0] ?? 'Read each word aloud and circle the focus sound.')}</p>`,
    `<table><tbody><tr><td><strong>${escapeHtml(phonics[0] ?? 'ship')}</strong></td><td><strong>${escapeHtml(phonics[1] ?? 'shop')}</strong></td><td><strong>${escapeHtml(phonics[2] ?? 'shell')}</strong></td></tr><tr><td><strong>${escapeHtml(phonics[3] ?? 'fish')}</strong></td><td><strong>${escapeHtml(phonics[4] ?? 'dish')}</strong></td><td><strong>${escapeHtml(phonics[5] ?? 'wish')}</strong></td></tr></tbody></table>`,
    `<p><strong>Sight Words:</strong> ${sight.map(escapeHtml).join(' &nbsp;•&nbsp; ')}</p>`,
    `<h2>2. Mathematics Practice — ${escapeHtml(drill?.label ?? 'Mental Maths & SA Coins')}</h2>`,
    `<ul>${maths.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>`,
    `<h2>3. Life Skills Theme: ${escapeHtml(bundle.plan.lifeSkillsTheme)}</h2>`,
    `<p>Draw a neat picture about today&apos;s theme and write one sentence underneath.</p>`,
  ].join('');

  return {
    id: `word-${Date.now()}`,
    kind: 'word',
    title: `Grade ${grade} Term ${term} Worksheet`,
    grade,
    orientation: 'portrait',
    ecoInkMode: false,
    twoUpA5: false,
    fontFamily: fontFamily || DEFAULT_SINGLE_STOREY_FONT,
    html,
    updatedAt: new Date().toISOString(),
  };
}

export function createStudioSlide(
  layout: StudioSlideLayout,
  grade: FoundationGrade,
  term: 1 | 2 | 3 | 4 = 1,
): StudioSlide {
  const id = `sl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const bundle = getGradeCapsBundle(grade, term);
  const hlSub = bundle.plan.subjects.homeLanguage;
  const drill = bundle.mathsDrillSamples[0];

  switch (layout) {
    case 'title':
      return {
        id,
        layout,
        title: `Grade ${grade} Classroom Lesson`,
        subtitle: `Term ${term} • Theme: ${bundle.plan.lifeSkillsTheme}`,
        items: ['Welcome to Morning Ring & Guided Practice'],
        rightItems: [],
        pictureCue: '',
        accentHex: '0284C7',
        bgHex: 'F4F7FB',
        textHex: '0F172A',
        notes: 'Display on the classroom projector as learners settle on the mat.',
      };
    case 'phonics':
      return {
        id,
        layout,
        title: `Jolly Phonics Sound — Grade ${grade}`,
        subtitle: hlSub.focusAreas[0] ?? 'Group 6: y x ch sh th TH • Read aloud together!',
        items: (hlSub.phonicsFocus ?? ['ship', 'shop', 'shell', 'fish', 'dish', 'wish']).slice(0, 6),
        rightItems: [],
        pictureCue: '',
        accentHex: 'A21CAF',
        bgHex: 'F4F7FB',
        textHex: '0F172A',
        notes: 'Clap syllables and point randomly to check decoding.',
      };
    case 'sight-words':
      return {
        id,
        layout,
        title: `Grade ${grade} Tricky & Sight Words`,
        subtitle: 'Flash & read quickly without sounding out!',
        items: (hlSub.sightWords ?? ['the', 'she', 'should', 'they', 'said', 'here']).slice(0, 6),
        rightItems: [],
        pictureCue: '',
        accentHex: '0284C7',
        bgHex: 'F4F7FB',
        textHex: '0F172A',
        notes: 'Use flashcards in chorus, then ask ability groups individually.',
      };
    case 'two-column':
      return {
        id,
        layout,
        title: 'Picture & Word Match',
        subtitle: 'Look at the picture cue and read the matching word',
        items: ['Say the sound slowly', 'Blend the word together', 'Use it in a sentence'],
        rightItems: (hlSub.sightWords ?? ['she', 'should', 'show', 'they']).slice(0, 4),
        pictureCue: 'Draw or paste a classroom picture / flashcard icon here',
        accentHex: '15803D',
        bgHex: 'F4F7FB',
        textHex: '0F172A',
        notes: 'Invite learners to act out the picture cue on the left.',
      };
    case 'maths':
      return {
        id,
        layout,
        title: drill?.label ?? `Grade ${grade} Mental Maths Warm-Up`,
        subtitle: bundle.plan.subjects.mathematics.focusAreas[0] ?? 'Count together!',
        items: (drill?.items ?? ['Count in 2s to 20', 'R5 + R2 = ?', '50c + 20c = ?', '15 - 5 = ?']).slice(0, 5),
        rightItems: [],
        pictureCue: '',
        accentHex: 'EA580C',
        bgHex: 'F4F7FB',
        textHex: '0F172A',
        notes: 'Use counters, number chart, or play SA coins.',
      };
    case 'blank':
      return {
        id,
        layout,
        title: 'Slide Title',
        subtitle: '',
        items: ['Type your classroom points here…'],
        rightItems: [],
        pictureCue: '',
        accentHex: '0284C7',
        bgHex: 'F4F7FB',
        textHex: '0F172A',
        notes: '',
      };
  }
}

export function createStarterSlidesDraft(params: {
  grade: FoundationGrade;
  term: 1 | 2 | 3 | 4;
  fontFamily: string;
}): SlidesStudioDraft {
  const { grade, term, fontFamily } = params;
  return {
    id: `slides-${Date.now()}`,
    kind: 'slides',
    title: `Grade ${grade} Term ${term} Lesson Deck`,
    grade,
    fontFamily: fontFamily || DEFAULT_SINGLE_STOREY_FONT,
    slides: [
      createStudioSlide('title', grade, term),
      createStudioSlide('phonics', grade, term),
      createStudioSlide('maths', grade, term),
    ],
    updatedAt: new Date().toISOString(),
  };
}

/* ==========================================================================
   Rich HTML -> Real .docx Exporter
   Preserves headings, bold/italic/underline/strike, font, size, color,
   highlight, alignment, bullet/numbered lists, tables, portrait/landscape,
   Eco-Ink B&W Copier Mode, and 2-Up A5 Half-Page Layout.
   ========================================================================== */

function cssColorToHex(raw: string | undefined | null): string | undefined {
  if (!raw) return undefined;
  const val = raw.trim().toLowerCase();
  if (!val || val === 'transparent' || val === 'inherit' || val === 'initial') return undefined;
  if (val.startsWith('#')) {
    const hex = val.slice(1);
    if (hex.length === 3) {
      return hex
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase();
    }
    if (hex.length === 6) return hex.toUpperCase();
  }
  const rgb = val.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgb) {
    const toHex = (n: string) => Math.min(255, Math.max(0, Number(n))).toString(16).padStart(2, '0');
    return `${toHex(rgb[1])}${toHex(rgb[2])}${toHex(rgb[3])}`.toUpperCase();
  }
  const named: Record<string, string> = {
    black: '000000',
    white: 'FFFFFF',
    red: 'DC2626',
    blue: '0284C7',
    green: '15803D',
    orange: 'EA580C',
    purple: 'A21CAF',
    yellow: 'FEF08A',
    gray: '475569',
    grey: '475569',
  };
  return named[val];
}

function parseFontSizeHalfPoints(el: HTMLElement, inherited?: number): number | undefined {
  const fs = el.style.fontSize;
  if (fs) {
    const pt = fs.match(/^([\d.]+)pt$/i);
    if (pt) return Math.round(Number(pt[1]) * 2);
    const px = fs.match(/^([\d.]+)px$/i);
    if (px) return Math.round(Number(px[1]) * 1.5);
  }
  if (el.tagName === 'FONT') {
    const attr = el.getAttribute('size');
    const map: Record<string, number> = {
      '1': 16,
      '2': 20,
      '3': 24,
      '4': 28,
      '5': 36,
      '6': 44,
      '7': 56,
    };
    if (attr && map[attr]) return map[attr];
  }
  return inherited;
}

function parseAlignment(el: HTMLElement): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  const align = (el.style.textAlign || el.getAttribute('align') || '').toLowerCase();
  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'right') return AlignmentType.RIGHT;
  if (align === 'justify') return AlignmentType.JUSTIFIED;
  if (align === 'left') return AlignmentType.LEFT;
  return undefined;
}

interface InlineRunStyle {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  color?: string;
  bgColor?: string;
  font?: string;
  size?: number;
}

function extractRunsFromNode(
  node: Node,
  inherited: InlineRunStyle,
  ecoInk: boolean,
  defaultFont: string,
  defaultSize: number,
): TextRun[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    if (!text) return [];
    const fillHex = !ecoInk && inherited.bgColor ? inherited.bgColor : undefined;
    return [
      new TextRun({
        text,
        bold: inherited.bold,
        italics: inherited.italics,
        underline: inherited.underline ? { type: UnderlineType.SINGLE } : undefined,
        strike: inherited.strike,
        font: inherited.font || defaultFont,
        size: inherited.size || defaultSize,
        color: ecoInk ? '000000' : inherited.color || '0F172A',
        shading: fillHex
          ? { type: ShadingType.CLEAR, color: 'auto', fill: fillHex }
          : undefined,
      }),
    ];
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();

  if (tag === 'BR') {
    return [new TextRun({ break: 1 })];
  }

  const next: InlineRunStyle = { ...inherited };
  if (tag === 'B' || tag === 'STRONG' || Number(el.style.fontWeight) >= 600 || el.style.fontWeight === 'bold') {
    next.bold = true;
  }
  if (tag === 'I' || tag === 'EM' || el.style.fontStyle === 'italic') {
    next.italics = true;
  }
  if (tag === 'U' || el.style.textDecoration.includes('underline')) {
    next.underline = true;
  }
  if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL' || el.style.textDecoration.includes('line-through')) {
    next.strike = true;
  }
  const color = cssColorToHex(el.style.color || (tag === 'FONT' ? el.getAttribute('color') : ''));
  if (color) next.color = color;

  const bg = cssColorToHex(el.style.backgroundColor);
  if (bg && bg !== 'FFFFFF') next.bgColor = bg;

  const face = el.style.fontFamily || (tag === 'FONT' ? el.getAttribute('face') : '');
  if (face) {
    next.font = face.split(',')[0].replace(/['"]/g, '').trim();
  }
  next.size = parseFontSizeHalfPoints(el, next.size);

  const runs: TextRun[] = [];
  el.childNodes.forEach((child) => {
    runs.push(...extractRunsFromNode(child, next, ecoInk, defaultFont, defaultSize));
  });
  return runs;
}

function convertHtmlToDocxElements(
  html: string,
  options: { fontFamily: string; ecoInk: boolean; compact: boolean },
): (Paragraph | Table)[] {
  const { fontFamily, ecoInk, compact } = options;
  const parser = new DOMParser();
  const parsed = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  const root = parsed.body.firstElementChild as HTMLElement | null;
  if (!root) return [new Paragraph({ text: '' })];

  const baseSize = compact ? 18 : 22;
  const tableBorders = {
    top: { style: BorderStyle.SINGLE, size: ecoInk ? 12 : 4, color: ecoInk ? '000000' : '94A3B8' },
    bottom: { style: BorderStyle.SINGLE, size: ecoInk ? 12 : 4, color: ecoInk ? '000000' : '94A3B8' },
    left: { style: BorderStyle.SINGLE, size: ecoInk ? 12 : 4, color: ecoInk ? '000000' : '94A3B8' },
    right: { style: BorderStyle.SINGLE, size: ecoInk ? 12 : 4, color: ecoInk ? '000000' : '94A3B8' },
  };

  const out: (Paragraph | Table)[] = [];

  const processBlock = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent ?? '').trim();
      if (txt) {
        out.push(
          new Paragraph({
            children: [
              new TextRun({
                text: txt,
                font: fontFamily,
                size: baseSize,
                color: ecoInk ? '000000' : '0F172A',
              }),
            ],
            spacing: { after: compact ? 60 : 100 },
          }),
        );
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (tag === 'H1' || tag === 'H2' || tag === 'H3') {
      const size =
        tag === 'H1' ? (compact ? 26 : 34) : tag === 'H2' ? (compact ? 22 : 28) : compact ? 20 : 24;
      const heading =
        tag === 'H1'
          ? HeadingLevel.HEADING_1
          : tag === 'H2'
            ? HeadingLevel.HEADING_2
            : HeadingLevel.HEADING_3;
      const runs = extractRunsFromNode(el, { bold: true, size }, ecoInk, fontFamily, size);
      out.push(
        new Paragraph({
          heading,
          alignment: parseAlignment(el),
          children: runs.length ? runs : [new TextRun({ text: ' ', font: fontFamily, size })],
          spacing: { before: compact ? 100 : 160, after: compact ? 50 : 80 },
        }),
      );
      return;
    }

    if (tag === 'UL' || tag === 'OL') {
      const items = Array.from(el.children).filter((c) => c.tagName.toUpperCase() === 'LI');
      items.forEach((li, idx) => {
        const liEl = li as HTMLElement;
        const prefix = tag === 'OL' ? `${idx + 1}. ` : '• ';
        const runs = extractRunsFromNode(liEl, {}, ecoInk, fontFamily, baseSize);
        out.push(
          new Paragraph({
            alignment: parseAlignment(liEl),
            indent: { left: 360 },
            children: [
              new TextRun({
                text: prefix,
                bold: true,
                font: fontFamily,
                size: baseSize,
                color: ecoInk ? '000000' : '0F172A',
              }),
              ...runs,
            ],
            spacing: { after: compact ? 45 : 70 },
          }),
        );
      });
      return;
    }

    if (tag === 'TABLE') {
      const trs = Array.from(el.querySelectorAll('tr'));
      if (trs.length === 0) return;
      out.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: trs.map((tr) => {
            const cells = Array.from(tr.children).filter(
              (c) => c.tagName.toUpperCase() === 'TD' || c.tagName.toUpperCase() === 'TH',
            );
            return new TableRow({
              children: cells.map((cell) => {
                const cellEl = cell as HTMLElement;
                const isHeader = cellEl.tagName.toUpperCase() === 'TH';
                const runs = extractRunsFromNode(
                  cellEl,
                  { bold: isHeader },
                  ecoInk,
                  fontFamily,
                  compact ? 17 : 20,
                );
                return new TableCell({
                  borders: tableBorders,
                  children: [
                    new Paragraph({
                      alignment: parseAlignment(cellEl),
                      children: runs.length
                        ? runs
                        : [new TextRun({ text: ' ', font: fontFamily, size: compact ? 17 : 20 })],
                      spacing: { before: 45, after: 45 },
                    }),
                  ],
                });
              }),
            });
          }),
        }),
      );
      return;
    }

    if (tag === 'DIV' && Array.from(el.children).some((c) => ['P', 'DIV', 'H1', 'H2', 'H3', 'UL', 'OL', 'TABLE'].includes(c.tagName.toUpperCase()))) {
      el.childNodes.forEach(processBlock);
      return;
    }

    // Default paragraph-like block (P, DIV, BLOCKQUOTE, etc.)
    const runs = extractRunsFromNode(el, {}, ecoInk, fontFamily, baseSize);
    out.push(
      new Paragraph({
        alignment: parseAlignment(el),
        children: runs.length ? runs : [new TextRun({ text: ' ', font: fontFamily, size: baseSize })],
        spacing: { after: compact ? 60 : 100 },
      }),
    );
  };

  root.childNodes.forEach(processBlock);
  return out.length > 0 ? out : [new Paragraph({ text: '' })];
}

function safeFileName(raw: string, fallback: string): string {
  return (
    raw
      .replace(/[^a-zA-Z0-9\s-_]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 64) || fallback
  );
}

export async function exportRichWordToDocx(draft: WordStudioDraft): Promise<void> {
  const fontFamily = draft.fontFamily || DEFAULT_SINGLE_STOREY_FONT;
  const ecoInk = draft.ecoInkMode;
  const twoUp = draft.twoUpA5;

  const footer = (compact: boolean) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: compact ? 120 : 220 },
      children: [
        new TextRun({
          text: `AletheiaTeacher Beta 0.2 • Grade ${draft.grade}${
            ecoInk ? ' • Eco-Ink B&W' : ''
          }${twoUp ? ' • 2-Up A5' : ''} • POPIA-Safe`,
          italics: true,
          font: fontFamily,
          size: compact ? 14 : 17,
          color: ecoInk ? '000000' : '64748B',
        }),
      ],
    });

  let doc: Document;

  if (twoUp) {
    const left = [...convertHtmlToDocxElements(draft.html, { fontFamily, ecoInk, compact: true }), footer(true)];
    const right = [...convertHtmlToDocxElements(draft.html, { fontFamily, ecoInk, compact: true }), footer(true)];
    const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
    const cutGuide = {
      style: BorderStyle.DASHED,
      size: ecoInk ? 12 : 8,
      color: ecoInk ? '000000' : '64748B',
    };

    const twoUpTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: { top: noBorder, bottom: noBorder, left: noBorder, right: cutGuide },
              margins: { top: 80, bottom: 80, left: 80, right: 200 },
              children: left,
            }),
            new TableCell({
              width: { size: 4, type: WidthType.PERCENTAGE },
              borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
              children: [new Paragraph({ text: '' })],
            }),
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
              margins: { top: 80, bottom: 80, left: 100, right: 80 },
              children: right,
            }),
          ],
        }),
      ],
    });

    doc = new Document({
      sections: [
        {
          properties: {
            page: {
              size: {
                orientation: PageOrientation.LANDSCAPE,
                width: 16838,
                height: 11906,
              },
              margin: { top: 520, bottom: 520, left: 520, right: 520 },
            },
          },
          children: [twoUpTable],
        },
      ],
    });
  } else {
    const isLandscape = draft.orientation === 'landscape';
    const elements = [
      ...convertHtmlToDocxElements(draft.html, { fontFamily, ecoInk, compact: false }),
      footer(false),
    ];

    doc = new Document({
      sections: [
        {
          properties: {
            page: {
              size: isLandscape
                ? { orientation: PageOrientation.LANDSCAPE, width: 16838, height: 11906 }
                : { orientation: PageOrientation.PORTRAIT, width: 11906, height: 16838 },
              margin: { top: 720, bottom: 720, left: 720, right: 720 },
            },
          },
          children: elements,
        },
      ],
    });
  }

  const blob = await Packer.toBlob(doc);
  const suffix = [
    draft.orientation === 'landscape' && !twoUp ? 'Landscape' : '',
    ecoInk ? 'EcoInk' : '',
    twoUp ? '2UpA5' : '',
  ]
    .filter(Boolean)
    .join('_');
  saveAs(blob, `${safeFileName(draft.title, 'AletheiaTeacher_Doc')}${suffix ? `_${suffix}` : ''}.docx`);
}

/* ==========================================================================
   Slides -> Real .pptx Exporter
   ========================================================================== */

export async function exportStudioSlidesToPptx(draft: SlidesStudioDraft): Promise<void> {
  const pptx = new PptxGenJS();
  const fontFace = draft.fontFamily || DEFAULT_SINGLE_STOREY_FONT;
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'AletheiaTeacher Beta 0.2';
  pptx.title = draft.title;

  draft.slides.forEach((s, idx) => {
    const slide = pptx.addSlide();
    const accent = (s.accentHex || '0284C7').replace('#', '');
    const bg = (s.bgHex || 'F4F7FB').replace('#', '');
    const fg = (s.textHex || '0F172A').replace('#', '');

    slide.background = { color: bg };

    // Top accent band
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: '100%',
      h: s.layout === 'title' ? 0.3 : 0.82,
      fill: { color: s.layout === 'title' ? accent : 'E2E8F0' },
    });

    slide.addText(s.title || 'Untitled Slide', {
      x: 0.6,
      y: s.layout === 'title' ? 1.55 : 0.16,
      w: 8.1,
      h: s.layout === 'title' ? 1.15 : 0.52,
      fontFace,
      fontSize: s.layout === 'title' ? 34 : 22,
      bold: true,
      color: fg,
    });

    if (s.layout !== 'title') {
      slide.addText(`${idx + 1} / ${draft.slides.length}`, {
        x: 8.75,
        y: 0.22,
        w: 0.9,
        h: 0.35,
        fontFace,
        fontSize: 11,
        bold: true,
        color: accent,
        align: 'right',
      });
    }

    if (s.subtitle.trim()) {
      slide.addText(s.subtitle, {
        x: 0.6,
        y: s.layout === 'title' ? 2.75 : 0.98,
        w: 8.8,
        h: 0.45,
        fontFace,
        fontSize: s.layout === 'title' ? 18 : 14,
        bold: s.layout !== 'title',
        color: accent,
      });
    }

    const cleanItems = s.items.filter((i) => i.trim());

    if (s.layout === 'phonics' || s.layout === 'sight-words') {
      cleanItems.slice(0, 6).forEach((word, wIdx) => {
        const col = wIdx % 3;
        const row = Math.floor(wIdx / 3);
        slide.addShape(pptx.ShapeType.rect, {
          x: 0.6 + col * 3.0,
          y: 1.65 + row * 1.45,
          w: 2.75,
          h: 1.15,
          fill: { color: 'FFFFFF' },
          line: { color: accent, width: 1.75 },
        });
        slide.addText(word, {
          x: 0.6 + col * 3.0,
          y: 1.65 + row * 1.45,
          w: 2.75,
          h: 1.15,
          fontFace,
          fontSize: 24,
          bold: true,
          align: 'center',
          valign: 'middle',
          color: fg,
        });
      });
    } else if (s.layout === 'two-column') {
      // Left: Picture cue card + points
      slide.addShape(pptx.ShapeType.rect, {
        x: 0.6,
        y: 1.55,
        w: 4.2,
        h: 1.55,
        fill: { color: 'FFFFFF' },
        line: { color: accent, width: 1.5, dashType: 'dash' },
      });
      slide.addText(s.pictureCue || 'Classroom Picture / Visual Prompt', {
        x: 0.75,
        y: 1.65,
        w: 3.9,
        h: 1.35,
        fontFace,
        fontSize: 15,
        italic: true,
        align: 'center',
        valign: 'middle',
        color: accent,
      });
      if (cleanItems.length > 0) {
        slide.addText(
          cleanItems.map((text) => ({
            text,
            options: { bullet: true, breakLine: true, fontFace, fontSize: 15, color: fg },
          })),
          { x: 0.6, y: 3.25, w: 4.2, h: 1.8, valign: 'top' },
        );
      }

      const rightClean = s.rightItems.filter((i) => i.trim());
      if (rightClean.length > 0) {
        slide.addText(
          rightClean.map((text) => ({
            text,
            options: { bullet: true, breakLine: true, fontFace, fontSize: 19, bold: true, color: fg },
          })),
          { x: 5.15, y: 1.6, w: 4.25, h: 3.4, valign: 'top', paraSpaceAfter: 10 },
        );
      }
    } else if (s.layout === 'maths') {
      cleanItems.slice(0, 6).forEach((item, mIdx) => {
        const col = mIdx % 2;
        const row = Math.floor(mIdx / 2);
        slide.addShape(pptx.ShapeType.rect, {
          x: 0.6 + col * 4.5,
          y: 1.6 + row * 1.15,
          w: 4.2,
          h: 0.92,
          fill: { color: 'FFFFFF' },
          line: { color: accent, width: 1.5 },
        });
        slide.addText(item, {
          x: 0.8 + col * 4.5,
          y: 1.6 + row * 1.15,
          w: 3.8,
          h: 0.92,
          fontFace,
          fontSize: 20,
          bold: true,
          valign: 'middle',
          color: fg,
        });
      });
    } else if (cleanItems.length > 0) {
      slide.addText(
        cleanItems.map((text) => ({
          text,
          options: { bullet: s.layout !== 'title', breakLine: true, fontFace, fontSize: 19, color: fg },
        })),
        {
          x: 0.65,
          y: s.layout === 'title' ? 3.5 : 1.6,
          w: 8.6,
          h: 3.3,
          valign: 'top',
          paraSpaceAfter: 10,
        },
      );
    }

    if (s.notes.trim()) {
      slide.addNotes(s.notes);
    }
  });

  await pptx.writeFile({
    fileName: `${safeFileName(draft.title, 'AletheiaTeacher_Slides')}.pptx`,
  });
}

/* ==========================================================================
   Inline AI Co-Pilot Helpers (Wired to Active Settings Provider + Offline Fallback)
   ========================================================================== */

function markdownishToCleanHtml(raw: string): string {
  const trimmed = raw.trim().replace(/^```(?:html|markdown)?\s*/i, '').replace(/```\s*$/, '');
  if (/<(h1|h2|p|ul|ol|table)\b/i.test(trimmed)) {
    return trimmed;
  }
  const lines = trimmed.split(/\r?\n/);
  const blocks: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      blocks.push('</ul>');
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }
    if (line.startsWith('### ')) {
      closeList();
      blocks.push(`<h3>${escapeHtml(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeList();
      blocks.push(`<h2>${escapeHtml(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      closeList();
      blocks.push(`<h1>${escapeHtml(line.slice(2))}</h1>`);
    } else if (/^[•\-*]\s+/.test(line)) {
      if (!inList) {
        blocks.push('<ul>');
        inList = true;
      }
      blocks.push(`<li>${escapeHtml(line.replace(/^[•\-*]\s+/, ''))}</li>`);
    } else {
      closeList();
      blocks.push(`<p>${escapeHtml(line)}</p>`);
    }
  }
  closeList();
  return blocks.join('');
}

export async function aiGenerateWordDocument(params: {
  prompt: string;
  grade: FoundationGrade;
  term: 1 | 2 | 3 | 4;
  schoolName: string;
  hl: string;
  fal: string;
  learners: Learner[];
}): Promise<{ html: string; title: string; usedLive: boolean; note: string }> {
  const { prompt, grade, term, schoolName, hl, fal, learners } = params;
  const topic = prompt.trim() || `Grade ${grade} Term ${term} CAPS Worksheet`;

  const ai = await generateAiText({
    system:
      `You are AletheiaTeacher Co-Pilot for South African Foundation Phase (Grade ${grade}, Term ${term}). ` +
      `Home Language (HL): ${hl}. First Additional Language (FAL): ${fal}. ` +
      `Output clean, classroom-ready HTML using ONLY <h1>, <h2>, <p>, <ul>, <ol>, <li>, <strong>, and <table> tags (no <html>/<body>/<style> wrapper). ` +
      `Never include real learner names or ID numbers.`,
    prompt: `Create a printable Grade ${grade} Foundation Phase Word document for "${schoolName || 'Primary School'}" about: ${topic}. Include clear instructions and ${hl}${hl !== fal ? ` / ${fal}` : ''} support where appropriate.`,
    learners,
  });

  if (ai.ok && ai.text) {
    return {
      html: markdownishToCleanHtml(ai.text),
      title: topic.slice(0, 56),
      usedLive: true,
      note: `Generated with ${getActiveProviderLabel()}.`,
    };
  }

  // Offline CAPS fallback
  const bundle = getGradeCapsBundle(grade, term);
  const hlSub = bundle.plan.subjects.homeLanguage;
  const drill = bundle.mathsDrillSamples[0];
  const bilingual = buildBilingualWordPairs(
    [...(hlSub.phonicsFocus ?? []).slice(0, 4), ...(hlSub.sightWords ?? []).slice(0, 2)],
    hl,
    fal,
  );
  const isLetter = /letter|parent|homework|notice|ouer/i.test(topic);

  const html = isLetter
    ? [
        `<h1 style="text-align: center;">${escapeHtml(schoolName || 'Foundation Phase Primary School')}</h1>`,
        `<p style="text-align: center;"><strong>Grade ${grade} Parent Letter • Term ${term}</strong> (${escapeHtml(hl)} &amp; ${escapeHtml(fal)})</p>`,
        `<p>Dear Parents &amp; Guardians,</p>`,
        `<p>This week in Grade ${grade} we are focusing on: <strong>${escapeHtml(topic)}</strong> (CAPS Theme: ${escapeHtml(bundle.plan.lifeSkillsTheme)}).</p>`,
        `<h2>Weekly Vocabulary (${escapeHtml(hl)} ↔ ${escapeHtml(fal)})</h2>`,
        `<ul>${bilingual.map((pair) => `<li>${escapeHtml(pair)}</li>`).join('')}</ul>`,
        `<h2>Maths Focus</h2>`,
        `<p>${escapeHtml(bundle.plan.subjects.mathematics.focusAreas[0] ?? 'Skip counting and South African coins.')}</p>`,
        `<p><strong>Parent Signature:</strong> ______________________ &nbsp;&nbsp; <strong>Date:</strong> ____________</p>`,
      ].join('')
    : [
        `<h1 style="text-align: center;">${escapeHtml(schoolName || 'Foundation Phase Primary School')}</h1>`,
        `<p style="text-align: center;"><strong>Grade ${grade} CAPS Activity — ${escapeHtml(topic)}</strong></p>`,
        `<p><strong>Name:</strong> ________________________ &nbsp;&nbsp; <strong>Date:</strong> ______________</p>`,
        `<h2>1. ${escapeHtml(hl)} &amp; ${escapeHtml(fal)} Word Practice</h2>`,
        `<ul>${bilingual.map((pair) => `<li>${escapeHtml(pair)}</li>`).join('')}</ul>`,
        `<h2>2. Maths Practice (${escapeHtml(drill?.label ?? 'Mental Maths')})</h2>`,
        `<ul>${(drill?.items ?? ['R2 + R1 = ___', 'R5 + R2 = ___']).slice(0, 4).map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`,
      ].join('');

  return {
    html,
    title: topic.slice(0, 56),
    usedLive: false,
    note: ai.error
      ? `${ai.error} Used Offline CAPS template instead.`
      : 'Generated using Offline Foundation Phase CAPS template (configure an AI provider in Settings for custom AI generation).',
  };
}

export async function aiGenerateSlideDeck(params: {
  prompt: string;
  grade: FoundationGrade;
  term: 1 | 2 | 3 | 4;
  hl: string;
  fal: string;
  learners: Learner[];
}): Promise<{ slides: StudioSlide[]; title: string; usedLive: boolean; note: string }> {
  const { prompt, grade, term, hl, fal, learners } = params;
  const topic = prompt.trim() || `Grade ${grade} Term ${term} Lesson`;

  const ai = await generateAiText({
    system:
      `You are AletheiaTeacher Co-Pilot for South African Foundation Phase (Grade ${grade}, Term ${term}, HL: ${hl}, FAL: ${fal}). ` +
      `Return ONLY valid JSON: an array of 4 slide objects with keys: layout ("title"|"phonics"|"two-column"|"maths"|"blank"), title (string), subtitle (string), items (string[]), rightItems (string[]), pictureCue (string), notes (string). No markdown fences.`,
    prompt: `Build a 4-slide Grade ${grade} classroom PowerPoint deck about: ${topic}.`,
    learners,
  });

  if (ai.ok && ai.text) {
    try {
      const cleaned = ai.text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
      const jsonMatch = cleaned.match(/\[[\s\S]*\]/);
      const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned) as Array<Partial<StudioSlide>>;
      if (Array.isArray(parsed) && parsed.length > 0) {
        const accents = ['0284C7', 'A21CAF', '15803D', 'EA580C'];
        const slides: StudioSlide[] = parsed.slice(0, 8).map((item, idx) => {
          const validLayout: StudioSlideLayout =
            item.layout && item.layout in STUDIO_SLIDE_LAYOUT_LABELS
              ? item.layout
              : idx === 0
                ? 'title'
                : 'blank';
          return {
            id: `ai-sl-${Date.now()}-${idx}`,
            layout: validLayout,
            title: String(item.title || `Slide ${idx + 1}`),
            subtitle: String(item.subtitle || ''),
            items: Array.isArray(item.items) ? item.items.map(String) : [],
            rightItems: Array.isArray(item.rightItems) ? item.rightItems.map(String) : [],
            pictureCue: String(item.pictureCue || ''),
            accentHex: accents[idx % accents.length],
            bgHex: 'F4F7FB',
            textHex: '0F172A',
            notes: String(item.notes || ''),
          };
        });
        return {
          slides,
          title: topic.slice(0, 56),
          usedLive: true,
          note: `Generated ${slides.length} slides with ${getActiveProviderLabel()}.`,
        };
      }
    } catch {
      // fall through to offline deck
    }
  }

  // Offline CAPS 4-slide fallback
  const bundle = getGradeCapsBundle(grade, term);
  const hlSub = bundle.plan.subjects.homeLanguage;
  const drill = bundle.mathsDrillSamples[0];
  const bilingual = buildBilingualWordPairs(
    [...(hlSub.phonicsFocus ?? []).slice(0, 3), ...(hlSub.sightWords ?? []).slice(0, 3)],
    hl,
    fal,
  );

  const slides: StudioSlide[] = [
    {
      ...createStudioSlide('title', grade, term),
      title: topic.slice(0, 48),
      subtitle: `Grade ${grade} • Term ${term} (${hl} / ${fal})`,
    },
    {
      ...createStudioSlide('phonics', grade, term),
      title: `${hl} Phonics & ${fal} Words`,
      items: bilingual.slice(0, 6),
    },
    {
      ...createStudioSlide('two-column', grade, term),
      title: `Guided Discussion: ${topic.slice(0, 32)}`,
      pictureCue: `Show classroom picture card for "${topic.slice(0, 28)}"`,
      rightItems: (hlSub.sightWords ?? ['look', 'read', 'play', 'good']).slice(0, 4),
    },
    {
      ...createStudioSlide('maths', grade, term),
      title: drill?.label ?? `Grade ${grade} Mental Maths`,
      items: (drill?.items ?? ['R2 + R1 = ?', 'R5 + R2 = ?', '10 + 5 = ?', '20 - 5 = ?']).slice(0, 4),
    },
  ];

  return {
    slides,
    title: topic.slice(0, 56),
    usedLive: false,
    note: ai.error
      ? `${ai.error} Used Offline CAPS slide template instead.`
      : 'Built 4 slides using Offline Foundation Phase CAPS templates.',
  };
}

export type InlineTextAction = 'rewrite' | 'simplify' | 'expand' | 'translate-fal' | 'translate-hl';

export async function aiTransformSelectedText(params: {
  text: string;
  action: InlineTextAction;
  grade: FoundationGrade;
  hl: string;
  fal: string;
  learners: Learner[];
}): Promise<{ text: string; usedLive: boolean; note: string }> {
  const { text, action, grade, hl, fal, learners } = params;
  const clean = text.trim();
  if (!clean) {
    return { text: '', usedLive: false, note: 'Select or enter some text first.' };
  }

  const instruction =
    action === 'rewrite'
      ? `Rewrite this text clearly and warmly for South African Grade ${grade} Foundation Phase learners/parents. Return ONLY the rewritten text.`
      : action === 'simplify'
        ? `Simplify this text into short, easy-to-read Grade ${grade} Foundation Phase sentences using simple vocabulary. Return ONLY the simplified text.`
        : action === 'expand'
        ? `Expand this into 2–3 clear, practical Grade ${grade} CAPS classroom sentences or steps. Return ONLY the expanded text.`
        : action === 'translate-fal'
          ? `Translate this text into ${fal} (South African Foundation Phase friendly). Return ONLY the translation.`
          : `Translate this text into ${hl} (South African Foundation Phase friendly). Return ONLY the translation.`;

  const ai = await generateAiText({
    system:
      `You are AletheiaTeacher Co-Pilot for South African Grade ${grade} teachers. Return plain text only (no quotes or markdown). Never ask for learner PII.`,
    prompt: `${instruction}\n\nText:\n${clean}`,
    learners,
  });

  if (ai.ok && ai.text) {
    return {
      text: ai.text.trim(),
      usedLive: true,
      note: `Updated with ${getActiveProviderLabel()}.`,
    };
  }

  // Offline fallback
  if (action === 'translate-fal' || action === 'translate-hl') {
    const target = action === 'translate-fal' ? fal : hl;
    const words = clean.split(/\s+/);
    const translated =
      words.length <= 4
        ? words.map((w) => translateFoundationWord(w.replace(/[.,!?]/g, ''), target)).join(' ')
        : `[${target} draft] ${clean}`;
    return {
      text: translated,
      usedLive: false,
      note: isAiConfigured() && ai.error
        ? `${ai.error} Used offline dictionary fallback.`
        : `Offline ${target} draft (configure an AI provider in Settings for full sentence translation).`,
    };
  }

  if (action === 'expand') {
    return {
      text: `${clean} Practise aloud with the class, then complete the matching activity neatly in the DBE Rainbow Workbook.`,
      usedLive: false,
      note: 'Expanded using offline classroom phrasing.',
    };
  }

  return {
    text: clean.charAt(0).toUpperCase() + clean.slice(1).replace(/\s+/g, ' '),
    usedLive: false,
    note: 'Tidied using offline mode (connect an AI provider in Settings for full rewriting).',
  };
}
