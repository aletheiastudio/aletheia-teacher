import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import PptxGenJS from 'pptxgenjs';
import { getGradeCapsBundle } from '../data/capsCurriculum';
import { askGeminiCoPilot, isAiConfigured } from './geminiAssistant';
import type {
  AppSettings,
  CapsRating,
  CapsWeekPlan,
  ClassroomHelperState,
  FoundationGrade,
  Learner,
  RotationStation,
  SchoolTimetable,
  SubjectKey,
  WeekdayKey,
} from '../types/teacher';

export type WordBlockType =
  | 'letterhead'
  | 'title-instructions'
  | 'phonics-box'
  | 'handwriting-lines'
  | 'maths-grid'
  | 'custom-table'
  | 'paragraph'
  | 'signoff';

export interface WordBlock {
  id: string;
  type: WordBlockType;
  heading: string;
  body: string;
  items: string[];
  tableRows?: string[][];
  lineSpacingMm?: string;
}

export interface WordDocDraft {
  title: string;
  grade: FoundationGrade;
  groups: string[];
  schoolName: string;
  homeLanguage?: string;
  firstAdditionalLanguage?: string;
  ecoInkMode?: boolean;
  twoUpA5Layout?: boolean;
  fontFamily?: string;
  blocks: WordBlock[];
}

export type SlideLayoutType =
  | 'title'
  | 'flashcard'
  | 'maths-drill'
  | 'two-column'
  | 'morning-ring'
  | 'custom';

export interface SlideDraft {
  id: string;
  layout: SlideLayoutType;
  title: string;
  subtitle: string;
  bullets: string[];
  rightBullets?: string[];
  notes: string;
  accentHex: string;
}

export interface PptxDeckDraft {
  title: string;
  grade: FoundationGrade;
  groups: string[];
  homeLanguage?: string;
  firstAdditionalLanguage?: string;
  fontFamily?: string;
  slides: SlideDraft[];
}

export type GuidedDocType =
  | 'worksheet'
  | 'homework'
  | 'bilingual-flashcards'
  | 'parent-letter'
  | 'assessment-task'
  | 'sias-summary'
  | 'pptx-deck';

export const DEFAULT_SINGLE_STOREY_FONT = 'Teachers Pet';
export const FOUNDATION_PHASE_FONT_STACK =
  '"Teachers Pet", "ABC Junior Typing", "Century Gothic", sans-serif';

export const WORD_BLOCK_LABELS: Record<WordBlockType, string> = {
  letterhead: 'School Letterhead Header',
  'title-instructions': 'Title & Instructions',
  'phonics-box': 'Phonics / Word Box',
  'handwriting-lines': 'Ruled Handwriting Lines',
  'maths-grid': 'Maths Drill / Coin Grid',
  'custom-table': 'Custom Table',
  paragraph: 'Paragraph Text',
  signoff: 'Teacher / Parent Sign-off',
};

export const SLIDE_LAYOUT_LABELS: Record<SlideLayoutType, string> = {
  title: 'Title Slide',
  flashcard: 'Phonics / Sight-Word Flashcard',
  'maths-drill': 'Mental Maths / Rands & Cents Drill',
  'two-column': 'Two-Column Comparison',
  'morning-ring': 'Morning Ring Board',
  custom: 'Custom Content Slide',
};

/* ---------- South African Dual-Language (HL + FAL) Vocabulary Helper ---------- */

const SA_BILINGUAL_LEXICON: Record<
  string,
  Record<string, string>
> = {
  ship: { Afrikaans: 'skip', isiXhosa: 'inqanawa', isiZulu: 'umkhumbi', Sepedi: 'sekepe', Sesotho: 'sekepe', Setswana: 'sekepe' },
  shop: { Afrikaans: 'winkel', isiXhosa: 'ivenkile', isiZulu: 'isitolo', Sepedi: 'lebenkele', Sesotho: 'lebenkele', Setswana: 'lebenkele' },
  shell: { Afrikaans: 'skulp', isiXhosa: 'iqokobhe', isiZulu: 'igobolondo', Sepedi: 'kgapetla', Sesotho: 'kgapetla', Setswana: 'kgapetla' },
  fish: { Afrikaans: 'vis', isiXhosa: 'intlanzi', isiZulu: 'inhlanzi', Sepedi: 'hlapi', Sesotho: 'tlhapi', Setswana: 'tlhapi' },
  dish: { Afrikaans: 'skottel', isiXhosa: 'isitya', isiZulu: 'isitsha', Sepedi: 'sebjaneng', Sesotho: 'sejana', Setswana: 'sejana' },
  wish: { Afrikaans: 'wens', isiXhosa: 'umnqweno', isiZulu: 'isifiso', Sepedi: 'kganyogo', Sesotho: 'takatso', Setswana: 'keletso' },
  sun: { Afrikaans: 'son', isiXhosa: 'ilanga', isiZulu: 'ilanga', Sepedi: 'letšatši', Sesotho: 'letsatsi', Setswana: 'letsatsi' },
  book: { Afrikaans: 'boek', isiXhosa: 'incwadi', isiZulu: 'incwadi', Sepedi: 'puku', Sesotho: 'buka', Setswana: 'buka' },
  water: { Afrikaans: 'water', isiXhosa: 'amanzi', isiZulu: 'amanzi', Sepedi: 'meetse', Sesotho: 'metsi', Setswana: 'metsi' },
  home: { Afrikaans: 'huis', isiXhosa: 'ikhaya', isiZulu: 'ikhaya', Sepedi: 'legae', Sesotho: 'lehae', Setswana: 'legae' },
  school: { Afrikaans: 'skool', isiXhosa: 'isikolo', isiZulu: 'isikole', Sepedi: 'sekolo', Sesotho: 'sekolo', Setswana: 'sekolo' },
  friend: { Afrikaans: 'vriend', isiXhosa: 'umhlobo', isiZulu: 'umngani', Sepedi: 'mogwera', Sesotho: 'motswalle', Setswana: 'tsala' },
  family: { Afrikaans: 'gesin', isiXhosa: 'usapho', isiZulu: 'umndeni', Sepedi: 'lapa', Sesotho: 'lelapa', Setswana: 'lelapa' },
  bread: { Afrikaans: 'brood', isiXhosa: 'isonka', isiZulu: 'isinkwa', Sepedi: 'borotho', Sesotho: 'borotho', Setswana: 'borotho' },
  tree: { Afrikaans: 'boom', isiXhosa: 'umthi', isiZulu: 'isihlahla', Sepedi: 'mohlare', Sesotho: 'sefate', Setswana: 'setlhare' },
  cat: { Afrikaans: 'kat', isiXhosa: 'ikati', isiZulu: 'ikati', Sepedi: 'katse', Sesotho: 'katse', Setswana: 'katse' },
  dog: { Afrikaans: 'hond', isiXhosa: 'inja', isiZulu: 'inja', Sepedi: 'mpša', Sesotho: 'ntja', Setswana: 'ntša' },
  rain: { Afrikaans: 'reën', isiXhosa: 'imvula', isiZulu: 'imvula', Sepedi: 'pula', Sesotho: 'pula', Setswana: 'pula' },
  the: { Afrikaans: 'die', isiXhosa: 'i-/u-', isiZulu: 'i-/u-', Sepedi: 'ye', Sesotho: 'e', Setswana: 'e' },
  and: { Afrikaans: 'en', isiXhosa: 'kunye', isiZulu: 'futhi', Sepedi: 'le', Sesotho: 'le', Setswana: 'le' },
  play: { Afrikaans: 'speel', isiXhosa: 'dlala', isiZulu: 'dlala', Sepedi: 'raloka', Sesotho: 'bapala', Setswana: 'tshameka' },
  read: { Afrikaans: 'lees', isiXhosa: 'funda', isiZulu: 'funda', Sepedi: 'bala', Sesotho: 'bala', Setswana: 'buisa' },
  write: { Afrikaans: 'skryf', isiXhosa: 'bhala', isiZulu: 'bhala', Sepedi: 'ngwala', Sesotho: 'ngola', Setswana: 'kwala' },
  count: { Afrikaans: 'tel', isiXhosa: 'bala', isiZulu: 'bala', Sepedi: 'bala', Sesotho: 'bala', Setswana: 'bala' },
  good: { Afrikaans: 'goed', isiXhosa: 'kuhle', isiZulu: 'kuhle', Sepedi: 'gabotse', Sesotho: 'hantle', Setswana: 'sentle' },
  here: { Afrikaans: 'hier', isiXhosa: 'apha', isiZulu: 'lapha', Sepedi: 'mo', Sesotho: 'mona', Setswana: 'fa' },
  with: { Afrikaans: 'met', isiXhosa: 'kunye', isiZulu: 'na-', Sepedi: 'le', Sesotho: 'le', Setswana: 'le' },
  have: { Afrikaans: 'het', isiXhosa: 'ndine', isiZulu: 'ngine', Sepedi: 'na le', Sesotho: 'na le', Setswana: 'na le' },
  look: { Afrikaans: 'kyk', isiXhosa: 'jonga', isiZulu: 'bheka', Sepedi: 'lebelela', Sesotho: 'sheba', Setswana: 'leba' },
  said: { Afrikaans: 'gesê', isiXhosa: 'wathi', isiZulu: 'wathi', Sepedi: 'o boletše', Sesotho: 'o itse', Setswana: 'o rile' },
  they: { Afrikaans: 'hulle', isiXhosa: 'bona', isiZulu: 'bona', Sepedi: 'bona', Sesotho: 'bona', Setswana: 'bona' },
};

const PARENT_GREETING_BY_LANG: Record<string, { greeting: string; closing: string; readTip: string }> = {
  English: {
    greeting: 'Dear Parents & Guardians,',
    readTip: 'Please practise reading aloud for 10 minutes each afternoon.',
    closing: 'Warm regards,',
  },
  Afrikaans: {
    greeting: 'Geagte Ouers en Voogde,',
    readTip: 'Oefen asseblief elke middag vir 10 minute hardoplees saam met u kind.',
    closing: 'Vriendelike groete,',
  },
  isiXhosa: {
    greeting: 'Bazali nabagcini babantwana ababekekileyo,',
    readTip: 'Nceda ufunde nomntwana wakho imizuzu eli-10 emva kwemini yonke.',
    closing: 'Ngombulelo omkhulu,',
  },
  isiZulu: {
    greeting: 'Bazali nababheki babafundi abathandekayo,',
    readTip: 'Sicela uzijwayeze ukufunda nomntwana wakho imizuzu eyi-10 njalo ntambama.',
    closing: 'Ngokuzithoba,',
  },
  Sepedi: {
    greeting: 'Batswadi le bahlokomedi ba ba hlomphegago,',
    readTip: 'Re kgopela gore le bale le ngwana metsotso ye 10 letšatši le lengwe le le lengwe.',
    closing: 'Ka tlhompho,',
  },
  Sesotho: {
    greeting: 'Batswadi le bahlokomedi ba hlomphehang,',
    readTip: 'Ka kopo bala le ngwana metsotso e 10 thapama e nngwe le e nngwe.',
    closing: 'Ka hlompho,',
  },
  Setswana: {
    greeting: 'Batsadi le batlhokomedi ba ba tlotlegang,',
    readTip: 'Tsweetswee buisa le ngwana metsotso e le 10 mo maitseboeng mangwe le mangwe.',
    closing: 'Ka tlotlo,',
  },
};

export function translateFoundationWord(word: string, targetLanguage: string): string {
  const clean = word.trim().toLowerCase();
  const entry = SA_BILINGUAL_LEXICON[clean];
  if (entry && entry[targetLanguage]) {
    return entry[targetLanguage];
  }
  // If target is English and word is in Afrikaans/isiXhosa/etc., check reverse lookup
  if (targetLanguage === 'English') {
    for (const [enWord, translations] of Object.entries(SA_BILINGUAL_LEXICON)) {
      if (Object.values(translations).some((v) => v.toLowerCase() === clean)) {
        return enWord;
      }
    }
  }
  return `[${targetLanguage}: ${word}]`;
}

export function buildBilingualWordPairs(
  words: string[],
  hl: string,
  fal: string,
): string[] {
  const unique = Array.from(new Set(words.map((w) => w.trim()).filter(Boolean)));
  const fallbackPool = ['book', 'school', 'water', 'friend', 'family', 'sun', 'read', 'count'];
  const source = unique.length >= 6 ? unique.slice(0, 8) : [...unique, ...fallbackPool].slice(0, 8);
  if (hl === fal) {
    return source;
  }
  return source.map((w) => {
    const hlWord = hl === 'English' ? w : translateFoundationWord(w, hl);
    const falWord = translateFoundationWord(w, fal);
    return `${hlWord}  ↔  ${falWord}`;
  });
}

export function createWordBlock(
  type: WordBlockType,
  grade: FoundationGrade,
  schoolName = '',
): WordBlock {
  const id = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const spacing = grade === 1 ? '25mm' : grade === 2 ? '17mm' : '8.5mm';
  switch (type) {
    case 'letterhead':
      return {
        id,
        type,
        heading: schoolName || 'Foundation Phase Primary School',
        body: `Grade ${grade} • CAPS Foundation Phase • Date: ________________`,
        items: [],
      };
    case 'title-instructions':
      return {
        id,
        type,
        heading: `Grade ${grade} Classroom Activity`,
        body: 'Read the instructions carefully and complete all sections neatly.',
        items: ['Name: ______________________', `Grade ${grade} • Group: ____________`],
      };
    case 'phonics-box':
      return {
        id,
        type,
        heading: 'Phonics & Sight-Word Box',
        body: 'Read each word aloud and circle the focus sound.',
        items: ['ship', 'shop', 'shell', 'fish', 'dish', 'wish'],
      };
    case 'handwriting-lines':
      return {
        id,
        type,
        heading: `Ruled Handwriting Practice (${spacing} Grade ${grade} Spacing)`,
        body: 'Trace and copy each word neatly between the solid and dashed lines.',
        items: ['ship', 'shop', 'fish'],
        lineSpacingMm: spacing,
      };
    case 'maths-grid':
      return {
        id,
        type,
        heading: 'Maths Drill & South African Coins',
        body: 'Solve each problem carefully.',
        items: ['R2 + R1 = R ___', 'R5 + R2 = R ___', '10, 15, ___, 25', '20 − 6 = ___'],
      };
    case 'custom-table':
      return {
        id,
        type,
        heading: 'Activity / Observation Table',
        body: '',
        items: [],
        tableRows: [
          ['Item', 'Learner Response', 'Level (1–7)'],
          ['Reading Fluency', '', ''],
          ['Phonics Blending', '', ''],
        ],
      };
    case 'paragraph':
      return {
        id,
        type,
        heading: 'Notes / Reading Passage',
        body: 'Write a short classroom passage, parent note, or learner reflection prompt here.',
        items: [],
      };
    case 'signoff':
      return {
        id,
        type,
        heading: 'Teacher & Parent Sign-Off',
        body: 'Parent / Guardian Signature: ______________________   Date: ____________',
        items: ['Teacher Comment: _____________________________________________'],
      };
  }
}

export function createSlide(layout: SlideLayoutType, grade: FoundationGrade): SlideDraft {
  const id = `sl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  switch (layout) {
    case 'title':
      return {
        id,
        layout,
        title: `Grade ${grade} Classroom Lesson`,
        subtitle: 'Foundation Phase CAPS Interactive Deck',
        bullets: ['Welcome to today’s lesson!'],
        notes: 'Display on classroom projector as learners gather on the mat.',
        accentHex: '0284C7',
      };
    case 'flashcard':
      return {
        id,
        layout,
        title: 'Phonics & Sight-Word Flashcards',
        subtitle: 'Read aloud together before the beat!',
        bullets: ['ship', 'shop', 'shell', 'fish'],
        notes: 'Point randomly to check decoding.',
        accentHex: 'A21CAF',
      };
    case 'maths-drill':
      return {
        id,
        layout,
        title: 'Mental Maths & Rands / Cents',
        subtitle: `Grade ${grade} Warm-Up`,
        bullets: ['Count in 2s & 5s together', 'R5 + R2 + R1 = ?', '50c + 20c + 10c = ?'],
        notes: 'Use classroom play coins or number chart.',
        accentHex: 'EA580C',
      };
    case 'two-column':
      return {
        id,
        layout,
        title: 'Compare & Sort',
        subtitle: 'Left Group vs Right Group',
        bullets: ['Initial sh-: ship, shop, shell'],
        rightBullets: ['Final -sh: fish, dish, wish'],
        notes: 'Invite learners to sort words into the two columns.',
        accentHex: '0284C7',
      };
    case 'morning-ring':
      return {
        id,
        layout,
        title: `Good Morning, Grade ${grade}!`,
        subtitle: 'Calendar • Weather • Today’s Theme',
        bullets: [
          'What day of the week is it today?',
          'Look outside: What is the weather like?',
          'Share one kind thing you can do today.',
        ],
        notes: 'Run during Morning Ring before Home Language.',
        accentHex: '15803D',
      };
    case 'custom':
      return {
        id,
        layout,
        title: 'Classroom Activity Slide',
        subtitle: `Grade ${grade} • Guided Practice`,
        bullets: ['Step 1: Listen carefully', 'Step 2: Work neatly in your DBE Workbook'],
        notes: '',
        accentHex: '0284C7',
      };
  }
}

export function createBlankWordDraft(
  grade: FoundationGrade,
  groups: string[],
  schoolName = '',
  hl = 'English',
  fal = 'Afrikaans',
  fontFamily = DEFAULT_SINGLE_STOREY_FONT,
): WordDocDraft {
  return {
    title: `Grade ${grade} Blank Document`,
    grade,
    groups,
    schoolName,
    homeLanguage: hl,
    firstAdditionalLanguage: fal,
    ecoInkMode: false,
    twoUpA5Layout: false,
    fontFamily,
    blocks: [
      createWordBlock('letterhead', grade, schoolName),
      createWordBlock('title-instructions', grade, schoolName),
    ],
  };
}

export function createBlankDeckDraft(
  grade: FoundationGrade,
  groups: string[],
  hl = 'English',
  fal = 'Afrikaans',
  fontFamily = DEFAULT_SINGLE_STOREY_FONT,
): PptxDeckDraft {
  return {
    title: `Grade ${grade} Classroom Presentation`,
    grade,
    groups,
    homeLanguage: hl,
    firstAdditionalLanguage: fal,
    fontFamily,
    slides: [createSlide('title', grade)],
  };
}

export function buildCapsWordDraft(
  docType: Exclude<GuidedDocType, 'pptx-deck'>,
  grade: FoundationGrade,
  term: 1 | 2 | 3 | 4,
  customTopic: string,
  groups: string[],
  schoolName = '',
  options?: {
    homeLanguage?: string;
    firstAdditionalLanguage?: string;
    ecoInkMode?: boolean;
    twoUpA5Layout?: boolean;
    fontFamily?: string;
  },
): WordDocDraft {
  const bundle = getGradeCapsBundle(grade, term);
  const hlSubject = bundle.plan.subjects.homeLanguage;
  const drill = bundle.mathsDrillSamples[0];
  const topicLabel = customTopic.trim() || bundle.plan.lifeSkillsTheme;
  const hl = options?.homeLanguage || 'English';
  const fal = options?.firstAdditionalLanguage || (hl === 'English' ? 'Afrikaans' : 'English');
  const fontFamily = options?.fontFamily || DEFAULT_SINGLE_STOREY_FONT;
  const ecoInkMode = Boolean(options?.ecoInkMode);
  const twoUpA5Layout = Boolean(options?.twoUpA5Layout);

  const sharedMeta = {
    grade,
    groups,
    schoolName,
    homeLanguage: hl,
    firstAdditionalLanguage: fal,
    ecoInkMode,
    twoUpA5Layout,
    fontFamily,
  };

  if (docType === 'bilingual-flashcards') {
    const baseWords = [
      ...(hlSubject.phonicsFocus ?? []).slice(0, 4),
      ...(hlSubject.sightWords ?? []).slice(0, 4),
    ];
    const pairs = buildBilingualWordPairs(baseWords, hl, fal);
    const tableRows: string[][] = [
      [`Home Language (${hl})`, `First Additional Language (${fal})`, 'Tick (✓)'],
      ...baseWords.slice(0, 8).map((w) => [
        hl === 'English' ? w : translateFoundationWord(w, hl),
        translateFoundationWord(w, fal),
        '☐',
      ]),
    ];

    return {
      ...sharedMeta,
      title: `Grade ${grade} Bilingual Flashcards & Sight Words (${hl} / ${fal})`,
      blocks: [
        createWordBlock('letterhead', grade, schoolName),
        {
          id: 'bi-title',
          type: 'title-instructions',
          heading: `Grade ${grade} Dual-Language Flashcards & Vocabulary (${hl} + ${fal})`,
          body: `Theme: ${topicLabel} • Term ${term}. Cut along the lines or practise reading each ${hl} and ${fal} word pair aloud.`,
          items: ['Name: ______________________', `HL: ${hl} • FAL: ${fal}`],
        },
        {
          id: 'bi-cards',
          type: 'phonics-box',
          heading: `Bilingual Word Cards (${hl} ↔ ${fal})`,
          body: 'Point and say each word in both languages.',
          items: pairs,
        },
        {
          id: 'bi-table',
          type: 'custom-table',
          heading: `Dual-Language Sight-Word Check (${hl} & ${fal})`,
          body: '',
          items: [],
          tableRows,
        },
      ],
    };
  }

  if (docType === 'parent-letter') {
    const hlPack = PARENT_GREETING_BY_LANG[hl] ?? PARENT_GREETING_BY_LANG.English;
    const falPack = PARENT_GREETING_BY_LANG[fal] ?? PARENT_GREETING_BY_LANG.Afrikaans;
    const bilingualVocab = buildBilingualWordPairs(
      [...(hlSubject.phonicsFocus ?? []).slice(0, 4), ...(hlSubject.sightWords ?? []).slice(0, 2)],
      hl,
      fal,
    );

    return {
      ...sharedMeta,
      title: `Grade ${grade} Bilingual Parent Letter (${hl} & ${fal}) — Term ${term}`,
      blocks: [
        createWordBlock('letterhead', grade, schoolName),
        {
          id: 'pl-hl',
          type: 'paragraph',
          heading: `Parent Update — ${hl} (Home Language)`,
          body: `${hlPack.greeting} This week in Grade ${grade} (Term ${term}), our Life Skills theme is "${topicLabel}". ${hlPack.readTip} Maths focus: ${bundle.plan.subjects.mathematics.focusAreas[0] ?? 'Number range & South African coins'}. ${hlPack.closing} Grade ${grade} Teacher.`,
          items: [],
        },
        ...(hl !== fal
          ? [
              {
                id: 'pl-fal',
                type: 'paragraph' as const,
                heading: `Ouerbrief / Parent Summary — ${fal} (FAL)`,
                body: `${falPack.greeting} Grade ${grade} Term ${term} • Theme: "${topicLabel}". ${falPack.readTip} ${falPack.closing} Grade ${grade} Teacher.`,
                items: [],
              },
            ]
          : []),
        {
          id: 'pl-vocab',
          type: 'phonics-box',
          heading: `Weekly Vocabulary to Practise (${hl} ↔ ${fal})`,
          body: 'Read and discuss these words together at home.',
          items: bilingualVocab,
        },
        createWordBlock('signoff', grade, schoolName),
      ],
    };
  }

  if (docType === 'homework') {
    const bilingualSight = buildBilingualWordPairs(
      (hlSubject.sightWords ?? []).slice(0, 4),
      hl,
      fal,
    );
    return {
      ...sharedMeta,
      title: `Grade ${grade} Weekly Homework Sheet — Term ${term}`,
      blocks: [
        createWordBlock('letterhead', grade, schoolName),
        {
          id: 'hw-title',
          type: 'title-instructions',
          heading: `Grade ${grade} Weekly Parent Homework Sheet (${hl} / ${fal})`,
          body: `Theme: ${topicLabel}. Please spend 10 minutes each afternoon practising the CAPS skills below.`,
          items: [`Term ${term} • Groups: ${groups.join(', ') || 'All'}`],
        },
        {
          id: 'hw-phonics',
          type: 'phonics-box',
          heading: `1. Weekly ${hl} Phonics & ${fal} Vocabulary`,
          body: 'Read aloud with your child and tick each word once fluent.',
          items: [...(hlSubject.phonicsFocus ?? []).slice(0, 6), ...bilingualSight],
        },
        {
          id: 'hw-maths',
          type: 'maths-grid',
          heading: `2. Mathematics Practice (${drill?.label ?? 'Mental Maths'})`,
          body: `Aligned to ${bundle.plan.subjects.mathematics.dbeWorkbookRefs[0]?.pages ?? 'DBE Workbook'}.`,
          items: drill?.items ?? [],
        },
        createWordBlock('signoff', grade, schoolName),
      ],
    };
  }

  if (docType === 'sias-summary') {
    return {
      ...sharedMeta,
      title: `Grade ${grade} SIAS SNA 1/2 Support Summary (POPIA-Safe)`,
      blocks: [
        createWordBlock('letterhead', grade, schoolName),
        {
          id: 'sias-head',
          type: 'title-instructions',
          heading: 'SIAS SNA 1 / SNA 2 Classroom Support Summary (POPIA-Safe)',
          body: 'Use anonymized learner codes only (e.g., L-2B-01). Never include learner ID numbers when sharing.',
          items: [`Grade ${grade} • Term ${term}`, `HL: ${hl} • FAL: ${fal}`],
        },
        {
          id: 'sias-tbl',
          type: 'custom-table',
          heading: 'Classroom Differentiation & Intervention Log',
          body: '',
          items: [],
          tableRows: [
            ['Support Domain', 'Observed Classroom Need', 'Teacher Accommodation'],
            [`Home Language (${hl})`, '', 'Phonics tiles / front seating'],
            [`FAL (${fal})`, '', 'Visual bilingual flashcards'],
            ['Mathematics', '', 'Concrete counters / number line'],
          ],
        },
        createWordBlock('signoff', grade, schoolName),
      ],
    };
  }

  if (docType === 'assessment-task') {
    return {
      ...sharedMeta,
      title: `Grade ${grade} CAPS Informal Assessment Task — ${topicLabel}`,
      blocks: [
        createWordBlock('letterhead', grade, schoolName),
        {
          id: 'as-head',
          type: 'title-instructions',
          heading: `Grade ${grade} CAPS Assessment Task (1–7 Scale)`,
          body: `Topic: ${topicLabel} • Term ${term} • HL: ${hl} / FAL: ${fal}. Observe and record learner achievement on the DBE 1–7 rubric.`,
          items: ['Name: ______________________', 'Date: ____________'],
        },
        {
          id: 'as-phonics',
          type: 'phonics-box',
          heading: `Part A: ${hl} Phonics & Reading Check`,
          body: 'Learner reads and writes the weekly focus words independently.',
          items: hlSubject.phonicsFocus ?? [],
        },
        {
          id: 'as-maths',
          type: 'maths-grid',
          heading: `Part B: ${drill?.label ?? 'Mathematics Check'}`,
          body: 'Learner solves each problem using concrete or mental strategies.',
          items: drill?.items ?? [],
        },
        {
          id: 'as-rubric',
          type: 'custom-table',
          heading: 'DBE 7-Point Achievement Recording Grid',
          body: '',
          items: [],
          tableRows: [
            ['Assessment Criterion', 'Level (1–7)', 'Teacher Observation'],
            [`${hl} Phonics Decoding & Spelling`, '', ''],
            [`${fal} Oral Vocabulary Check`, '', ''],
            ['Number Range & SA Money', '', ''],
          ],
        },
      ],
    };
  }

  // Default: Worksheet
  return {
    ...sharedMeta,
    title: `Grade ${grade} CAPS Worksheet — ${topicLabel}`,
    blocks: [
      createWordBlock('letterhead', grade, schoolName),
      {
        id: 'ws-title',
        type: 'title-instructions',
        heading: `Grade ${grade} Differentiated CAPS Worksheet`,
        body: `Theme: ${topicLabel} • HL: ${hl} / FAL: ${fal} • Groups: ${groups.join(', ') || 'All Learners'}`,
        items: ['Name: ______________________', 'Date: ____________'],
      },
      {
        id: 'ws-phonics',
        type: 'phonics-box',
        heading: `1. Weekly ${hl} Phonics & Sight Words`,
        body: hlSubject.focusAreas[0] ?? 'Read and circle the weekly sounds.',
        items: hlSubject.phonicsFocus ?? [],
      },
      {
        id: 'ws-hw',
        type: 'handwriting-lines',
        heading: `2. Handwriting Practice (${bundle.handwritingSpacingMm} Grade ${grade} Lines)`,
        body: 'Write each word neatly on the ruled lines below.',
        items: (hlSubject.phonicsFocus ?? []).slice(0, 4),
        lineSpacingMm: bundle.handwritingSpacingMm,
      },
      {
        id: 'ws-maths',
        type: 'maths-grid',
        heading: `3. Mathematics: ${drill?.label ?? 'Mental Maths'}`,
        body: bundle.plan.subjects.mathematics.focusAreas[0] ?? '',
        items: drill?.items ?? [],
      },
    ],
  };
}

export function buildCapsDeckDraft(
  grade: FoundationGrade,
  term: 1 | 2 | 3 | 4,
  customTopic: string,
  groups: string[],
  options?: {
    homeLanguage?: string;
    firstAdditionalLanguage?: string;
    fontFamily?: string;
  },
): PptxDeckDraft {
  const bundle = getGradeCapsBundle(grade, term);
  const hlSubject = bundle.plan.subjects.homeLanguage;
  const drill = bundle.mathsDrillSamples[0];
  const topic = customTopic.trim() || bundle.plan.lifeSkillsTheme;
  const hl = options?.homeLanguage || 'English';
  const fal = options?.firstAdditionalLanguage || (hl === 'English' ? 'Afrikaans' : 'English');
  const fontFamily = options?.fontFamily || DEFAULT_SINGLE_STOREY_FONT;

  const slides: SlideDraft[] = [
    {
      id: 'auto-sl-1',
      layout: 'morning-ring',
      title: `Good Morning, Grade ${grade}!`,
      subtitle: `Term ${term} • Theme: ${topic}`,
      bullets: [
        'Check today’s weather and calendar together',
        `Our Life Skills theme: ${topic}`,
        `Active Groups: ${groups.join(' • ') || 'All Learners'}`,
      ],
      notes: 'Start on the classroom mat during Morning Ring.',
      accentHex: '15803D',
    },
    {
      id: 'auto-sl-2',
      layout: 'flashcard',
      title: `Grade ${grade} ${hl} Phonics Flashcards`,
      subtitle: hlSubject.focusAreas[0] ?? 'Weekly Phonics',
      bullets: (hlSubject.phonicsFocus ?? []).slice(0, 6),
      notes: 'Read aloud together, then ask individual groups to decode.',
      accentHex: 'A21CAF',
    },
  ];

  if (hl !== fal) {
    slides.push({
      id: 'auto-sl-bilingual',
      layout: 'flashcard',
      title: `Bilingual Flashcards: ${hl} ↔ ${fal}`,
      subtitle: `First Additional Language (${fal}) Oral Vocabulary`,
      bullets: buildBilingualWordPairs(
        [...(hlSubject.phonicsFocus ?? []).slice(0, 3), ...(hlSubject.sightWords ?? []).slice(0, 3)],
        hl,
        fal,
      ).slice(0, 6),
      notes: `Say the ${hl} word first, then invite learners to repeat the ${fal} word together.`,
      accentHex: '0284C7',
    });
  }

  slides.push({
    id: 'auto-sl-3',
    layout: 'maths-drill',
    title: drill?.label ?? `Grade ${grade} Mental Maths`,
    subtitle: bundle.plan.subjects.mathematics.focusAreas[0] ?? '',
    bullets: (drill?.items ?? []).slice(0, 5),
    notes: 'Use counters, number charts, or play coins for concrete support.',
    accentHex: 'EA580C',
  });

  return {
    title: `Grade ${grade} Term ${term} Classroom Deck — ${topic}`,
    grade,
    groups,
    homeLanguage: hl,
    firstAdditionalLanguage: fal,
    fontFamily,
    slides,
  };
}

export async function autoGenerateWithGeminiOrOffline(params: {
  docType: GuidedDocType;
  grade: FoundationGrade;
  term: 1 | 2 | 3 | 4;
  topic: string;
  groups: string[];
  schoolName: string;
  learners: Learner[];
  homeLanguage?: string;
  firstAdditionalLanguage?: string;
  ecoInkMode?: boolean;
  twoUpA5Layout?: boolean;
  fontFamily?: string;
}): Promise<{
  wordDraft?: WordDocDraft;
  deckDraft?: PptxDeckDraft;
  mode: 'live' | 'offline';
  redacted: number;
}> {
  const {
    docType,
    grade,
    term,
    topic,
    groups,
    schoolName,
    learners,
    homeLanguage,
    firstAdditionalLanguage,
    ecoInkMode,
    twoUpA5Layout,
    fontFamily,
  } = params;
  const langNote =
    homeLanguage && firstAdditionalLanguage
      ? ` (HL: ${homeLanguage}, FAL: ${firstAdditionalLanguage})`
      : '';
  const prompt = `Create concise Grade ${grade} Term ${term} CAPS Foundation Phase classroom items${langNote} for a ${docType} on "${topic || 'weekly CAPS focus'}".`;
  const ai = await askGeminiCoPilot(prompt, learners);
  const aiLines = ai.reply
    .split('\n')
    .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean);

  if (docType === 'pptx-deck') {
    const base = buildCapsDeckDraft(grade, term, topic, groups, {
      homeLanguage,
      firstAdditionalLanguage,
      fontFamily,
    });
    if (ai.mode === 'live' && aiLines.length >= 2) {
      base.slides.push({
        id: `ai-sl-${Date.now()}`,
        layout: 'custom',
        title: `Gemini Activity: ${topic || `Grade ${grade} CAPS`}`,
        subtitle: 'AI-Assisted Guided Practice',
        bullets: aiLines.slice(0, 5),
        notes: 'Generated via Gemini Co-Pilot (POPIA-safe).',
        accentHex: '0284C7',
      });
    }
    return { deckDraft: base, mode: ai.mode, redacted: ai.replacementsCount };
  }

  const baseDoc = buildCapsWordDraft(docType, grade, term, topic, groups, schoolName, {
    homeLanguage,
    firstAdditionalLanguage,
    ecoInkMode,
    twoUpA5Layout,
    fontFamily,
  });
  if (ai.mode === 'live' && aiLines.length >= 2) {
    baseDoc.blocks.push({
      id: `ai-blk-${Date.now()}`,
      type: 'paragraph',
      heading: 'Gemini Differentiated Extension',
      body: aiLines.slice(0, 4).join(' '),
      items: [],
    });
  }
  return { wordDraft: baseDoc, mode: ai.mode, redacted: ai.replacementsCount };
}

function sanitizeFilename(title: string): string {
  return title
    .replace(/[^a-zA-Z0-9\s-_]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 64);
}

function getTableBorders(ecoInk: boolean) {
  // Eco-Ink B&W Copier Mode: crisp 1.5pt (= 12 eighths of a point) pure black outline, zero fills
  const size = ecoInk ? 12 : 4;
  const color = ecoInk ? '000000' : '94A3B8';
  return {
    top: { style: BorderStyle.SINGLE, size, color },
    bottom: { style: BorderStyle.SINGLE, size, color },
    left: { style: BorderStyle.SINGLE, size, color },
    right: { style: BorderStyle.SINGLE, size, color },
  };
}

function renderBlocksToDocxElements(
  draft: WordDocDraft,
  compactForTwoUp: boolean,
): (Paragraph | Table)[] {
  const ecoInk = Boolean(draft.ecoInkMode);
  const font = draft.fontFamily || DEFAULT_SINGLE_STOREY_FONT;
  const primaryTextColor = ecoInk ? '000000' : '0F172A';
  const secondaryTextColor = ecoInk ? '000000' : '334155';
  const accentColor = ecoInk ? '000000' : '0284C7';
  const borders = getTableBorders(ecoInk);

  const titleSize = compactForTwoUp ? 24 : 30;
  const headingSize = compactForTwoUp ? 20 : 24;
  const bodySize = compactForTwoUp ? 18 : 22;
  const itemSize = compactForTwoUp ? 18 : 21;
  const hwSize = compactForTwoUp ? 20 : 26;

  const elements: (Paragraph | Table)[] = [];

  for (const block of draft.blocks) {
    if (block.type === 'letterhead') {
      elements.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: block.heading,
              bold: true,
              font,
              size: titleSize,
              color: primaryTextColor,
            }),
          ],
          spacing: { after: 40 },
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: block.body,
              font,
              size: compactForTwoUp ? 16 : 20,
              color: secondaryTextColor,
            }),
          ],
          spacing: { after: compactForTwoUp ? 100 : 180 },
          border: {
            bottom: {
              style: BorderStyle.SINGLE,
              size: ecoInk ? 12 : 6,
              color: ecoInk ? '000000' : 'CBD5E1',
            },
          },
        }),
      );
      continue;
    }

    elements.push(
      new Paragraph({
        children: [
          new TextRun({
            text: block.heading,
            bold: true,
            font,
            size: headingSize,
            color: primaryTextColor,
          }),
        ],
        spacing: { before: compactForTwoUp ? 110 : 180, after: compactForTwoUp ? 50 : 80 },
      }),
    );

    if (block.body.trim()) {
      elements.push(
        new Paragraph({
          children: [
            new TextRun({
              text: block.body,
              font,
              size: bodySize,
              color: secondaryTextColor,
            }),
          ],
          spacing: { after: compactForTwoUp ? 60 : 100 },
        }),
      );
    }

    if (block.type === 'custom-table' && block.tableRows && block.tableRows.length > 0) {
      elements.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: block.tableRows.map(
            (row, rIdx) =>
              new TableRow({
                children: row.map(
                  (cell) =>
                    new TableCell({
                      borders,
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: cell || ' ',
                              bold: rIdx === 0,
                              font,
                              size: compactForTwoUp ? 16 : 20,
                              color: primaryTextColor,
                            }),
                          ],
                          spacing: { before: 40, after: 40 },
                        }),
                      ],
                    }),
                ),
              }),
          ),
        }),
      );
    } else if (block.type === 'phonics-box' && block.items.filter((i) => i.trim()).length > 0) {
      // Crisp bordered word-card grid (2 columns in 2-up, 3 columns in full A4) — zero fill in Eco-Ink mode!
      const words = block.items.filter((i) => i.trim());
      const cols = compactForTwoUp ? 2 : 3;
      const rows: TableRow[] = [];
      for (let i = 0; i < words.length; i += cols) {
        const slice = words.slice(i, i + cols);
        while (slice.length < cols) slice.push('');
        rows.push(
          new TableRow({
            children: slice.map(
              (word) =>
                new TableCell({
                  borders,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: word || ' ',
                          bold: true,
                          font,
                          size: compactForTwoUp ? 19 : 24,
                          color: primaryTextColor,
                        }),
                      ],
                      spacing: { before: 70, after: 70 },
                    }),
                  ],
                }),
            ),
          }),
        );
      }
      elements.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows,
        }),
      );
    } else if (block.type === 'handwriting-lines') {
      const lineFill = compactForTwoUp ? '__________________________' : '________________________________________';
      for (const word of block.items.filter((w) => w.trim())) {
        elements.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `${word}   ${lineFill}`,
                font,
                size: hwSize,
                color: accentColor,
              }),
            ],
            spacing: { before: compactForTwoUp ? 60 : 100, after: compactForTwoUp ? 90 : 140 },
          }),
        );
      }
    } else if (block.type === 'maths-grid' && block.items.filter((i) => i.trim()).length > 0) {
      const drills = block.items.filter((i) => i.trim());
      const rows: TableRow[] = [];
      for (let i = 0; i < drills.length; i += 2) {
        const left = drills[i] ?? '';
        const right = drills[i + 1] ?? '';
        rows.push(
          new TableRow({
            children: [left, right].map(
              (text) =>
                new TableCell({
                  borders,
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: text || ' ',
                          bold: true,
                          font,
                          size: itemSize,
                          color: primaryTextColor,
                        }),
                      ],
                      spacing: { before: 65, after: 65 },
                    }),
                  ],
                }),
            ),
          }),
        );
      }
      elements.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows,
        }),
      );
    } else {
      for (const item of block.items.filter((i) => i.trim())) {
        elements.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `• ${item}`,
                font,
                size: itemSize,
                color: primaryTextColor,
              }),
            ],
            spacing: { after: 50 },
          }),
        );
      }
    }
  }

  elements.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: compactForTwoUp ? 140 : 240 },
      children: [
        new TextRun({
          text: `AletheiaTeacher Beta 0.2 • Grade ${draft.grade}${
            draft.ecoInkMode ? ' • Eco-Ink B&W' : ''
          }${draft.twoUpA5Layout ? ' • 2-Up A5' : ''} • POPIA-Safe`,
          italics: true,
          font,
          size: compactForTwoUp ? 14 : 17,
          color: ecoInk ? '000000' : '64748B',
        }),
      ],
    }),
  );

  return elements;
}

export async function exportWordDocument(draft: WordDocDraft): Promise<void> {
  const twoUp = Boolean(draft.twoUpA5Layout);
  const ecoInk = Boolean(draft.ecoInkMode);

  let doc: Document;

  if (twoUp) {
    // 2-Up A5 Half-Page Layout: Landscape A4 with identical worksheets side-by-side and dashed cut guide
    const leftCopy = renderBlocksToDocxElements(draft, true);
    const rightCopy = renderBlocksToDocxElements(draft, true);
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
              margins: { top: 100, bottom: 100, left: 100, right: 240 },
              children: leftCopy,
            }),
            new TableCell({
              width: { size: 4, type: WidthType.PERCENTAGE },
              borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
              children: [new Paragraph({ text: '' })],
            }),
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
              margins: { top: 100, bottom: 100, left: 120, right: 100 },
              children: rightCopy,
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
                width: 16838, // A4 Landscape width in twips (297mm)
                height: 11906, // A4 Landscape height in twips (210mm)
              },
              margin: { top: 540, bottom: 540, left: 540, right: 540 },
            },
          },
          children: [twoUpTable],
        },
      ],
    });
  } else {
    const children = renderBlocksToDocxElements(draft, false);
    doc = new Document({
      sections: [
        {
          properties: {
            page: {
              margin: { top: 720, bottom: 720, left: 720, right: 720 },
            },
          },
          children,
        },
      ],
    });
  }

  const blob = await Packer.toBlob(doc);
  const suffix = [draft.ecoInkMode ? 'EcoInk' : '', draft.twoUpA5Layout ? '2UpA5' : '']
    .filter(Boolean)
    .join('_');
  const baseName = sanitizeFilename(draft.title) || 'AletheiaTeacher_Document';
  saveAs(blob, `${baseName}${suffix ? `_${suffix}` : ''}.docx`);
}

export async function exportPowerPointDeck(draft: PptxDeckDraft): Promise<void> {
  const pptx = new PptxGenJS();
  const fontFace = draft.fontFamily || DEFAULT_SINGLE_STOREY_FONT;
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'AletheiaTeacher Beta 0.2';
  pptx.title = draft.title;

  draft.slides.forEach((slideItem, idx) => {
    const slide = pptx.addSlide();
    const accent = slideItem.accentHex.replace('#', '') || '0284C7';
    slide.background = { color: slideItem.layout === 'title' ? 'E9EEF5' : 'F4F7FB' };

    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: '100%',
      h: slideItem.layout === 'title' ? 0.25 : 0.85,
      fill: { color: slideItem.layout === 'title' ? accent : 'E2E8F0' },
    });

    slide.addText(slideItem.title, {
      x: 0.6,
      y: slideItem.layout === 'title' ? 1.6 : 0.18,
      w: 8.2,
      h: slideItem.layout === 'title' ? 1.1 : 0.52,
      fontFace,
      fontSize: slideItem.layout === 'title' ? 32 : 22,
      bold: true,
      color: '0F172A',
    });

    if (slideItem.layout !== 'title') {
      slide.addText(`Slide ${idx + 1}`, {
        x: 8.8,
        y: 0.24,
        w: 0.9,
        h: 0.35,
        fontFace,
        fontSize: 11,
        bold: true,
        color: accent,
        align: 'right',
      });
    }

    if (slideItem.subtitle.trim()) {
      slide.addText(slideItem.subtitle, {
        x: 0.6,
        y: slideItem.layout === 'title' ? 2.8 : 1.0,
        w: 8.8,
        h: 0.45,
        fontFace,
        fontSize: slideItem.layout === 'title' ? 18 : 14,
        bold: slideItem.layout !== 'title',
        color: accent,
      });
    }

    if (slideItem.layout === 'two-column') {
      const leftLines = slideItem.bullets
        .filter((b) => b.trim())
        .map((text) => ({
          text,
          options: { bullet: true, breakLine: true, fontFace, fontSize: 17, color: '0F172A' },
        }));
      const rightLines = (slideItem.rightBullets ?? [])
        .filter((b) => b.trim())
        .map((text) => ({
          text,
          options: { bullet: true, breakLine: true, fontFace, fontSize: 17, color: '0F172A' },
        }));

      if (leftLines.length > 0) {
        slide.addText(leftLines, { x: 0.6, y: 1.6, w: 4.2, h: 3.3, valign: 'top' });
      }
      if (rightLines.length > 0) {
        slide.addText(rightLines, { x: 5.1, y: 1.6, w: 4.2, h: 3.3, valign: 'top' });
      }
    } else if (slideItem.layout === 'flashcard') {
      const words = slideItem.bullets.filter((b) => b.trim()).slice(0, 6);
      words.forEach((w, wIdx) => {
        const col = wIdx % 2;
        const row = Math.floor(wIdx / 2);
        slide.addShape(pptx.ShapeType.rect, {
          x: 0.7 + col * 4.5,
          y: 1.6 + row * 1.15,
          w: 4.1,
          h: 0.95,
          fill: { color: 'FFFFFF' },
          line: { color: accent, width: 1.5 },
        });
        slide.addText(w, {
          x: 0.7 + col * 4.5,
          y: 1.6 + row * 1.15,
          w: 4.1,
          h: 0.95,
          fontFace,
          fontSize: 22,
          bold: true,
          align: 'center',
          valign: 'middle',
          color: '0F172A',
        });
      });
    } else {
      const bulletLines = slideItem.bullets
        .filter((b) => b.trim())
        .map((text) => ({
          text,
          options: { bullet: true, breakLine: true, fontFace, fontSize: 18, color: '0F172A' },
        }));

      if (bulletLines.length > 0) {
        slide.addText(bulletLines, {
          x: 0.7,
          y: slideItem.layout === 'title' ? 3.6 : 1.6,
          w: 8.6,
          h: 3.4,
          valign: 'top',
          paraSpaceAfter: 10,
        });
      }
    }

    if (slideItem.notes.trim()) {
      slide.addNotes(slideItem.notes);
    }
  });

  await pptx.writeFile({
    fileName: `${sanitizeFilename(draft.title) || 'AletheiaTeacher_Deck'}.pptx`,
  });
}

/* ---------- 1-Click HOD / Subject Advisor Term Moderation Pack (.docx) ---------- */

const SUBJECT_LIST: { key: SubjectKey; label: string }[] = [
  { key: 'homeLanguage', label: 'Home Language' },
  { key: 'fal', label: 'First Additional Language' },
  { key: 'mathematics', label: 'Mathematics' },
  { key: 'lifeSkills', label: 'Life Skills' },
];

export async function exportTermModerationPack(params: {
  learners: Learner[];
  settings: AppSettings;
}): Promise<{ usedGemini: boolean; filename: string }> {
  const { learners, settings } = params;
  const font = settings.schoolFontName || DEFAULT_SINGLE_STOREY_FONT;
  const borders = getTableBorders(false);
  const bundle = getGradeCapsBundle(
    settings.grade,
    settings.term,
    settings.className || `${settings.grade}A`,
  );

  // Build CAPS Pacing Checklist rows
  const pacingRows: string[][] = [
    ['Subject', 'Hrs/Wk', 'Key CAPS Focus & DBE Pages', 'Outcomes', 'Coverage', 'HOD ✓'],
    ...SUBJECT_LIST.map(({ key, label }) => {
      const sub = bundle.plan.subjects[key];
      const pct =
        sub.totalOutcomes > 0 ? Math.round((sub.completedOutcomes / sub.totalOutcomes) * 100) : 0;
      const dbe = sub.dbeWorkbookRefs[0]?.pages ?? 'DBE Workbook';
      return [
        label,
        `${sub.hoursPerWeek}h`,
        `${sub.focusAreas[0] ?? 'CAPS Core'} (${dbe})`,
        `${sub.completedOutcomes}/${sub.totalOutcomes}`,
        `${pct}%`,
        '☐',
      ];
    }),
  ];

  // Build 1-7 Mark Distribution Summary rows
  const markSummaryRows: string[][] = [
    ['Subject', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'Avg', 'Pass (≥L4)'],
    ...SUBJECT_LIST.map(({ key, label }) => {
      const counts: Record<CapsRating, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
      let sum = 0;
      let passed = 0;
      for (const l of learners) {
        const r = l.ratings[key];
        counts[r] += 1;
        sum += r;
        if (r >= 4) passed += 1;
      }
      const avg = learners.length > 0 ? (sum / learners.length).toFixed(1) : '—';
      const passRate = learners.length > 0 ? `${Math.round((passed / learners.length) * 100)}%` : '—';
      return [
        label,
        String(counts[1]),
        String(counts[2]),
        String(counts[3]),
        String(counts[4]),
        String(counts[5]),
        String(counts[6]),
        String(counts[7]),
        avg,
        passRate,
      ];
    }),
  ];

  // Collect diagnostic metrics (POPIA-safe — zero learner names sent to Gemini)
  const lowScoringBySubject = SUBJECT_LIST.map(({ key, label }) => {
    const lowCount = learners.filter((l) => l.ratings[key] <= 3).length;
    return { key, label, lowCount };
  }).sort((a, b) => b.lowCount - a.lowCount);

  const tagCounts = new Map<string, number>();
  for (const l of learners) {
    for (const tag of l.observationTags ?? []) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([t, c]) => `${t} (${c})`);

  let diagnosticParagraphs: string[] = [];
  let usedGemini = false;

  const hasLiveKey = isAiConfigured();
  if (hasLiveKey) {
    const summaryPrompt =
      `Draft a concise South African Foundation Phase HOD Diagnostic Error Analysis & Intervention Plan for Grade ${settings.grade} Term ${settings.term} (${learners.length} learners, HL: ${settings.languageOfInstruction}, FAL: ${settings.firstAdditionalLanguage}). ` +
      `Low-scoring learner counts (Levels 1-3): ${lowScoringBySubject.map((s) => `${s.label}: ${s.lowCount}`).join(', ')}. ` +
      `Observed classroom bottlenecks: ${topTags.length > 0 ? topTags.join(', ') : 'Phonics decoding and number sense'}. ` +
      `Provide 4 concise bullet points covering root causes and concrete SIAS SNA 1/2 classroom interventions. Do not include any learner names.`;
    const aiRes = await askGeminiCoPilot(summaryPrompt, learners);
    if (aiRes.mode === 'live' && aiRes.reply.trim()) {
      usedGemini = true;
      diagnosticParagraphs = aiRes.reply
        .split('\n')
        .map((line) => line.replace(/^[•\-*]\s*/, '').trim())
        .filter(Boolean)
        .slice(0, 8);
    }
  }

  if (diagnosticParagraphs.length === 0) {
    const topWeak = lowScoringBySubject[0];
    diagnosticParagraphs = [
      `Priority Subject Identified: ${topWeak?.label ?? 'Home Language'} (${
        topWeak?.lowCount ?? 0
      } learner(s) currently scoring Levels 1–3 out of ${learners.length} enrolled).`,
      `Common Classroom Observations: ${
        topTags.length > 0
          ? topTags.join(', ')
          : 'Blending focus digraphs, sight-word fluency, and concrete number sense within the grade range.'
      }`,
      `Planned Classroom Differentiation: Schedule targeted 15-minute small-group Reading Mat and Maths Games rotations for Springboks/support learners using concrete counters, phonics flashcards, and DBE Rainbow Workbook scaffolding.`,
      `SIAS & Parent Partnership: Open or review SNA 1 support logs for all Level 1–3 learners, share weekly POPIA-safe homework guidance (${settings.languageOfInstruction} / ${settings.firstAdditionalLanguage}), and review progress at mid-term SBST moderation.`,
    ];
  }

  const makeTable = (rows: string[][]) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: rows.map(
        (row, rIdx) =>
          new TableRow({
            children: row.map(
              (cell) =>
                new TableCell({
                  borders,
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: cell || ' ',
                          bold: rIdx === 0,
                          font,
                          size: 18,
                          color: '0F172A',
                        }),
                      ],
                      spacing: { before: 45, after: 45 },
                    }),
                  ],
                }),
            ),
          }),
      ),
    });

  const children: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_1,
      children: [
        new TextRun({
          text: settings.schoolName || 'Foundation Phase Primary School',
          bold: true,
          font,
          size: 30,
          color: '0F172A',
        }),
      ],
      spacing: { after: 60 },
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `FORMAL TERM ${settings.term} MODERATION PACK (HOD / SUBJECT ADVISOR)`,
          bold: true,
          font,
          size: 22,
          color: '0284C7',
        }),
      ],
      spacing: { after: 140 },
    }),
    makeTable([
      ['School EMIS', settings.emisNumber || 'Not Set', 'Academic Year', String(settings.academicYear)],
      [
        'Grade & Class',
        `Grade ${settings.grade} (${settings.className || `${settings.grade}A`})`,
        'Teacher',
        settings.teacherName || 'Foundation Phase Teacher',
      ],
      [
        'Home Language (HL)',
        settings.languageOfInstruction,
        'First Additional Lang (FAL)',
        settings.firstAdditionalLanguage,
      ],
      [
        'Learners Assessed',
        String(learners.length),
        'Date Generated',
        new Date().toLocaleDateString('en-ZA'),
      ],
    ]),
    new Paragraph({
      children: [
        new TextRun({
          text: '1. Term CAPS Pacing & ATP Coverage Checklist',
          bold: true,
          font,
          size: 24,
          color: '0F172A',
        }),
      ],
      spacing: { before: 240, after: 90 },
    }),
    makeTable(pacingRows),
    new Paragraph({
      children: [
        new TextRun({
          text: '2. Class 1–7 DBE CAPS Mark Distribution Summary',
          bold: true,
          font,
          size: 24,
          color: '0F172A',
        }),
      ],
      spacing: { before: 240, after: 90 },
    }),
    makeTable(markSummaryRows),
    new Paragraph({
      children: [
        new TextRun({
          text: `3. Diagnostic Error Analysis & Planned Interventions (${
            usedGemini ? 'Gemini-Assisted • POPIA-Safe' : 'Offline CAPS Diagnostic Template'
          })`,
          bold: true,
          font,
          size: 24,
          color: '0F172A',
        }),
      ],
      spacing: { before: 240, after: 90 },
    }),
    ...diagnosticParagraphs.map(
      (line) =>
        new Paragraph({
          children: [new TextRun({ text: `• ${line}`, font, size: 20, color: '0F172A' })],
          spacing: { after: 70 },
        }),
    ),
    new Paragraph({
      children: [
        new TextRun({
          text: '4. HOD / Subject Advisor Moderation Sign-Off',
          bold: true,
          font,
          size: 24,
          color: '0F172A',
        }),
      ],
      spacing: { before: 240, after: 90 },
    }),
    makeTable([
      ['Role', 'Name', 'Signature', 'Date'],
      ['Class Teacher', settings.teacherName || '', '', ''],
      ['Departmental Head (HOD)', '', '', ''],
      ['District Subject Advisor', '', '', ''],
    ]),
  ];

  const doc = new Document({
    sections: [
      {
        properties: { page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } } },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = `Term${settings.term}_Moderation_Pack_Grade${settings.grade}_${settings.academicYear}.docx`;
  saveAs(blob, filename);
  return { usedGemini, filename };
}

/* ---------- 1-Click 2-Page Relief / Substitute Teacher Pack (.docx) ---------- */

function extractMedicalOrSupportAlerts(learners: Learner[]): string[][] {
  const rows: string[][] = [['Learner', 'Group', 'Medical / Allergy / Classroom Support Notes']];
  const alertKeys = ['medical', 'allergy', 'allergies', 'health', 'diet', 'asthma', 'medication', 'note', 'alert'];

  for (const l of learners) {
    const notes: string[] = [];
    if (l.customFields) {
      for (const [key, val] of Object.entries(l.customFields)) {
        if (val === '' || val === false || val === undefined || val === null) continue;
        const lowerKey = key.toLowerCase();
        if (alertKeys.some((k) => lowerKey.includes(k))) {
          notes.push(`${key}: ${String(val)}`);
        }
      }
    }
    if (l.siasStage !== 'none') {
      notes.push(`SIAS ${l.siasStage} active support (seat near front / extra guidance)`);
    }
    if (notes.length > 0) {
      rows.push([`${l.firstName} ${l.lastName}`, l.abilityGroup, notes.join(' • ')]);
    }
  }

  if (rows.length === 1) {
    // Clean blank write-in rows for printing when no medical/allergy fields are populated yet
    for (let i = 0; i < 4; i += 1) {
      rows.push(['', '', '']);
    }
  }
  return rows;
}

export async function exportReliefTeacherPack(params: {
  learners: Learner[];
  capsPlan: CapsWeekPlan;
  settings: AppSettings;
  helperState: ClassroomHelperState | null;
  abilityGroups: string[];
  rotationStations?: RotationStation[];
  schoolTimetable?: SchoolTimetable;
}): Promise<string> {
  const {
    learners,
    capsPlan,
    settings,
    helperState,
    abilityGroups,
    rotationStations,
    schoolTimetable,
  } = params;
  const font = settings.schoolFontName || DEFAULT_SINGLE_STOREY_FONT;
  const ecoBorders = getTableBorders(true);
  const stdBorders = getTableBorders(false);
  const bundle = getGradeCapsBundle(settings.grade, settings.term, capsPlan.className);
  const hl = bundle.plan.subjects.homeLanguage;
  const drill = bundle.mathsDrillSamples[0];

  const makeSimpleTable = (rows: string[][], eco = false) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: rows.map(
        (row, rIdx) =>
          new TableRow({
            children: row.map(
              (cell) =>
                new TableCell({
                  borders: eco ? ecoBorders : stdBorders,
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: cell || ' ',
                          bold: rIdx === 0,
                          font,
                          size: 17,
                          color: eco ? '000000' : '0F172A',
                        }),
                      ],
                      spacing: { before: 35, after: 35 },
                    }),
                  ],
                }),
            ),
          }),
      ),
    });

  // Page 1: Substitute Classroom Guide (prefers teacher's saved School Timetable for today)
  const dayNum = new Date().getDay();
  const weekdayMap: Record<number, WeekdayKey> = {
    1: 'monday',
    2: 'tuesday',
    3: 'wednesday',
    4: 'thursday',
    5: 'friday',
  };
  const todayKey: WeekdayKey = weekdayMap[dayNum] ?? 'monday';
  const savedDaySlots = schoolTimetable?.days[todayKey] ?? [];

  const timetableRows: string[][] = [
    ['Time', 'Session', 'Classroom Notes'],
    ...(savedDaySlots.length > 0
      ? savedDaySlots.map((s) => [`${s.startTime} – ${s.endTime}`, s.label, s.notes || ''])
      : capsPlan.dailyRoutine.length > 0
        ? capsPlan.dailyRoutine.map((b) => [b.timeRange, b.title, b.summary])
        : Array.from({ length: 6 }, () => ['', '', ''])),
  ];

  const stationRows: string[][] = [
    ['Station', 'Type', 'Activity / Instructions'],
    ...(rotationStations && rotationStations.length > 0
      ? rotationStations.map((st) => [st.title, st.badge, st.detail])
      : Array.from({ length: 4 }, () => ['', '', ''])),
  ];

  const groupRows: string[][] = [
    ['Reading / Ability Group', 'Learners'],
    ...abilityGroups.map((g) => {
      const names = learners
        .filter((l) => l.abilityGroup === g)
        .map((l) => `${l.firstName} ${l.lastName.charAt(0)}.`)
        .join(', ');
      return [g, names || '______________________________________________________'];
    }),
  ];

  const helperLine = (helperState?.assignments ?? [])
    .map((a) => `${a.role}: ${a.learner ? `${a.learner.firstName} ${a.learner.lastName}` : '________________'}`)
    .join('  •  ');

  const classListRows: string[][] = [
    ['#', 'Learner Name', 'Group', 'Reader Level', 'Present (✓)'],
    ...(learners.length > 0
      ? learners.slice(0, 35).map((l, idx) => [
          String(idx + 1),
          `${l.firstName} ${l.lastName}`,
          l.abilityGroup,
          l.readerLevel || '—',
          '☐',
        ])
      : Array.from({ length: 15 }, (_, idx) => [String(idx + 1), '', '', '', '☐'])),
  ];

  const page1: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `${settings.schoolName || 'Foundation Phase Primary School'} — RELIEF TEACHER PACK`,
          bold: true,
          font,
          size: 26,
          color: '0F172A',
        }),
      ],
      spacing: { after: 40 },
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `Grade ${settings.grade} (${settings.className || `${settings.grade}A`}) • Teacher: ${
            settings.teacherName || 'Class Teacher'
          } • HL: ${settings.languageOfInstruction} / FAL: ${
            settings.firstAdditionalLanguage
          } • Page 1 of 2 (Classroom Guide)`,
          font,
          size: 18,
          color: '334155',
        }),
      ],
      spacing: { after: 140 },
    }),
    new Paragraph({
      children: [new TextRun({ text: '1. Medical, Allergy & Learner Support Alerts', bold: true, font, size: 21, color: '0F172A' })],
      spacing: { before: 60, after: 55 },
    }),
    makeSimpleTable(extractMedicalOrSupportAlerts(learners)),
    new Paragraph({
      children: [new TextRun({ text: '2. Daily Classroom Timetable', bold: true, font, size: 21, color: '0F172A' })],
      spacing: { before: 140, after: 55 },
    }),
    makeSimpleTable(timetableRows),
    new Paragraph({
      children: [new TextRun({ text: '3. Reading Groups & Weekly Class Helpers', bold: true, font, size: 21, color: '0F172A' })],
      spacing: { before: 140, after: 55 },
    }),
    makeSimpleTable(groupRows),
    new Paragraph({
      children: [new TextRun({ text: '3b. Guided Reading & Rotation Stations', bold: true, font, size: 19, color: '0F172A' })],
      spacing: { before: 100, after: 45 },
    }),
    makeSimpleTable(stationRows),
    new Paragraph({
      children: [
        new TextRun({ text: 'Weekly Helpers: ', bold: true, font, size: 17, color: '0F172A' }),
        new TextRun({ text: helperLine || 'Ask the class Line Leader to assist.', font, size: 17, color: '334155' }),
      ],
      spacing: { before: 60, after: 100 },
    }),
    new Paragraph({
      children: [new TextRun({ text: '4. Class Attendance Register', bold: true, font, size: 21, color: '0F172A' })],
      spacing: { before: 80, after: 55 },
    }),
    makeSimpleTable(classListRows),
  ];

  // Page 2: Photocopy-Ready Eco-Ink Revision Worksheet
  const revisionDraft: WordDocDraft = {
    title: `Grade ${settings.grade} Relief Revision Worksheet`,
    grade: settings.grade,
    groups: abilityGroups,
    schoolName: settings.schoolName || 'Foundation Phase Primary School',
    homeLanguage: settings.languageOfInstruction,
    firstAdditionalLanguage: settings.firstAdditionalLanguage,
    ecoInkMode: true,
    twoUpA5Layout: false,
    fontFamily: font,
    blocks: [
      {
        id: 'rel-lh',
        type: 'letterhead',
        heading: `${settings.schoolName || 'Foundation Phase Primary School'} — Revision Worksheet`,
        body: `Grade ${settings.grade} • Term ${settings.term} Week ${capsPlan.week} • Name: ________________________   Date: ____________`,
        items: [],
      },
      {
        id: 'rel-ph',
        type: 'phonics-box',
        heading: `1. Read & Colour the Weekly ${settings.languageOfInstruction} Words`,
        body: hl.focusAreas[0] ?? 'Read each word twice and draw a circle around the focus sound.',
        items: [...(hl.phonicsFocus ?? []).slice(0, 6), ...(hl.sightWords ?? []).slice(0, 3)],
      },
      {
        id: 'rel-hw',
        type: 'handwriting-lines',
        heading: `2. Neat Handwriting Practice (${bundle.handwritingSpacingMm} Grade ${settings.grade} Lines)`,
        body: 'Copy each word neatly on the line.',
        items: (hl.phonicsFocus ?? ['ship', 'shop', 'fish']).slice(0, 4),
      },
      {
        id: 'rel-math',
        type: 'maths-grid',
        heading: `3. Mathematics Revision (${drill?.label ?? 'Mental Maths & Coins'})`,
        body: 'Work carefully. Check your answers when finished!',
        items: (drill?.items ?? ['R2 + R1 = ___', 'R5 + R2 = ___', '10 + 5 = ___', '20 − 4 = ___']).slice(0, 6),
      },
      {
        id: 'rel-draw',
        type: 'paragraph',
        heading: `4. Life Skills Drawing Box: "${capsPlan.lifeSkillsTheme}"`,
        body: 'Draw a neat picture about this week’s theme at the back of this page and write one sentence underneath.',
        items: [],
      },
    ],
  };

  const page2Elements = renderBlocksToDocxElements(revisionDraft, false);
  const page2Break = new Paragraph({
    pageBreakBefore: true,
    children: [
      new TextRun({
        text: 'PAGE 2 OF 2 — PHOTOCOPY-READY LEARNER REVISION WORKSHEET (ECO-INK B&W)',
        bold: true,
        font,
        size: 16,
        color: '000000',
      }),
    ],
    alignment: AlignmentType.CENTER,
    spacing: { after: 100 },
  });

  const doc = new Document({
    sections: [
      {
        properties: { page: { margin: { top: 640, bottom: 640, left: 680, right: 680 } } },
        children: [...page1, page2Break, ...page2Elements],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = `Relief_Teacher_Pack_Grade${settings.grade}_${capsPlan.className || 'Class'}.docx`;
  saveAs(blob, filename);
  return filename;
}

/* ---------- Official DBE SIAS Forms (.docx Export — Stored Locally) ---------- */

export type DbeSiasFormType = 'learner-profile' | 'sna1' | 'sna2' | 'sbst-isp';

export const DBE_SIAS_FORM_TITLES: Record<DbeSiasFormType, string> = {
  'learner-profile': 'DBE SIAS Learner Profile (Support Needs Overview)',
  sna1: 'DBE SIAS Support Needs Assessment 1 (SNA 1 — Teacher)',
  sna2: 'DBE SIAS Support Needs Assessment 2 (SNA 2 — SBST)',
  'sbst-isp': 'DBE SIAS SBST Referral & Individual Support Plan (ISP)',
};

export async function exportDbeSiasFormDocx(params: {
  formType: DbeSiasFormType;
  learner: Learner | null;
  settings: AppSettings;
  anonymizedOnly: boolean;
  draftSummary?: string;
  draftIntervention?: string;
}): Promise<string> {
  const { formType, learner, settings, anonymizedOnly, draftSummary, draftIntervention } = params;
  const font = settings.schoolFontName || DEFAULT_SINGLE_STOREY_FONT;
  const borders = getTableBorders(false);

  const makeTable = (rows: string[][]) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: rows.map(
        (row, rIdx) =>
          new TableRow({
            children: row.map(
              (cell) =>
                new TableCell({
                  borders,
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: cell || ' ',
                          bold: rIdx === 0,
                          font,
                          size: 18,
                          color: '0F172A',
                        }),
                      ],
                      spacing: { before: 45, after: 45 },
                    }),
                  ],
                }),
            ),
          }),
      ),
    });

  const learnerRef = !learner
    ? '__________________________'
    : anonymizedOnly
      ? learner.anonymizedCode
      : `${learner.firstName} ${learner.lastName} (${learner.anonymizedCode})`;

  const cemisRef = !learner || anonymizedOnly ? '________________' : learner.cemisNumber || '________________';
  const latestNote = learner?.siasNotes[0];
  const observationText = draftSummary?.trim() || latestNote?.summary || '';
  const interventionText = draftIntervention?.trim() || latestNote?.intervention || '';

  const formSpecificSections: (Paragraph | Table)[] = [];

  if (formType === 'learner-profile') {
    formSpecificSections.push(
      new Paragraph({
        children: [new TextRun({ text: '1. Learner Curriculum & Classroom Profile', bold: true, font, size: 22, color: '0F172A' })],
        spacing: { before: 180, after: 70 },
      }),
      makeTable([
        ['Learning Area', 'CAPS Level (1–7)', 'Strengths / Support Focus'],
        ['Home Language (' + settings.languageOfInstruction + ')', learner ? String(learner.ratings.homeLanguage) : '', ''],
        ['First Additional Language (' + settings.firstAdditionalLanguage + ')', learner ? String(learner.ratings.fal) : '', ''],
        ['Mathematics', learner ? String(learner.ratings.mathematics) : '', ''],
        ['Life Skills', learner ? String(learner.ratings.lifeSkills) : '', ''],
      ]),
      new Paragraph({
        children: [new TextRun({ text: '2. Early Screening, Attendance & Contextual Factors', bold: true, font, size: 22, color: '0F172A' })],
        spacing: { before: 180, after: 70 },
      }),
      makeTable([
        ['Domain', 'Status / Teacher Notes'],
        ['Guided Reader Level', learner?.readerLevel || ''],
        ['Attendance (Term Present / Absent)', learner ? `${learner.attendance.termDaysPresent} present / ${learner.attendance.termDaysAbsent} absent` : ''],
        ['Vision / Hearing / Speech Screening', ''],
        ['Home & Language Context', learner?.homeLanguage || settings.languageOfInstruction],
      ]),
    );
  } else if (formType === 'sna1') {
    formSpecificSections.push(
      new Paragraph({
        children: [new TextRun({ text: '1. Areas of Concern & Learner Strengths (Class Teacher)', bold: true, font, size: 22, color: '0F172A' })],
        spacing: { before: 180, after: 70 },
      }),
      makeTable([
        ['Observation Category', 'Observable Classroom Evidence'],
        [latestNote?.category || 'Literacy / Numeracy / Behaviour', observationText || ' '],
        ['Learner Strengths & Interests', ' '],
      ]),
      new Paragraph({
        children: [new TextRun({ text: '2. Classroom Curriculum Differentiation & Teacher Interventions', bold: true, font, size: 22, color: '0F172A' })],
        spacing: { before: 180, after: 70 },
      }),
      makeTable([
        ['Intervention Strategy', 'Frequency & Review Date', 'Outcome'],
        [interventionText || ' ', latestNote?.followUpDate || ' ', ' '],
        ['Parent / Guardian Consultation Notes', ' ', ' '],
      ]),
    );
  } else if (formType === 'sna2') {
    formSpecificSections.push(
      new Paragraph({
        children: [new TextRun({ text: '1. SBST Review of SNA 1 & Support Level Rating', bold: true, font, size: 22, color: '0F172A' })],
        spacing: { before: 180, after: 70 },
      }),
      makeTable([
        ['Support Domain', 'Support Level (Low / Moderate / High)', 'SBST Findings'],
        ['Curriculum & Assessment', '☐ Low   ☐ Moderate   ☐ High', observationText || ' '],
        ['Communication / Language', '☐ Low   ☐ Moderate   ☐ High', ' '],
        ['Sensory / Physical / Health', '☐ Low   ☐ Moderate   ☐ High', ' '],
      ]),
      new Paragraph({
        children: [new TextRun({ text: '2. School-Based Support Team (SBST) Action Plan', bold: true, font, size: 22, color: '0F172A' })],
        spacing: { before: 180, after: 70 },
      }),
      makeTable([
        ['Action / Accommodation', 'Responsible Person', 'Target Date'],
        [interventionText || ' ', settings.teacherName || 'Class Teacher', ' '],
        [' ', 'SBST Coordinator', ' '],
      ]),
    );
  } else {
    formSpecificSections.push(
      new Paragraph({
        children: [new TextRun({ text: '1. SBST Referral Summary & Individual Support Plan (ISP)', bold: true, font, size: 22, color: '0F172A' })],
        spacing: { before: 180, after: 70 },
      }),
      makeTable([
        ['ISP Goal (SMART)', 'Classroom / DBST Support Required', 'Person Responsible', 'Review Date'],
        [observationText || ' ', interventionText || ' ', settings.teacherName || 'Class Teacher', ' '],
        [' ', ' ', 'Parent / Guardian', ' '],
        [' ', ' ', 'DBST / Learning Support', ' '],
      ]),
      new Paragraph({
        children: [new TextRun({ text: '2. Parent Consent & Confidentiality Declaration (POPIA)', bold: true, font, size: 22, color: '0F172A' })],
        spacing: { before: 180, after: 70 },
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: 'I confirm that the support plan above was discussed with me and consent to school-based / district learning support in accordance with DBE SIAS Policy and POPIA.',
            font,
            size: 18,
            color: '0F172A',
          }),
        ],
        spacing: { after: 100 },
      }),
    );
  }

  const children: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: settings.schoolName || 'Foundation Phase Primary School',
          bold: true,
          font,
          size: 28,
          color: '0F172A',
        }),
      ],
      spacing: { after: 40 },
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: DBE_SIAS_FORM_TITLES[formType],
          bold: true,
          font,
          size: 22,
          color: '0284C7',
        }),
      ],
      spacing: { after: 120 },
    }),
    makeTable([
      ['Learner Reference', learnerRef, 'CEMIS / Accession No.', cemisRef],
      ['School EMIS', settings.emisNumber || '________________', 'Grade / Class', `Grade ${settings.grade} (${settings.className || `${settings.grade}A`})`],
      ['Teacher', settings.teacherName || '________________', 'Term / Year', `Term ${settings.term} • ${settings.academicYear}`],
    ]),
    ...formSpecificSections,
    new Paragraph({
      children: [new TextRun({ text: 'Signatures & Verification', bold: true, font, size: 21, color: '0F172A' })],
      spacing: { before: 200, after: 70 },
    }),
    makeTable([
      ['Role', 'Name', 'Signature', 'Date'],
      ['Class Teacher', settings.teacherName || '', '', ''],
      ['SBST Coordinator / HOD', '', '', ''],
      ['Parent / Guardian', '', '', ''],
    ]),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 180 },
      children: [
        new TextRun({
          text: `Stored locally on teacher PC • DBE SIAS Policy (${anonymizedOnly ? 'POPIA Anonymized' : 'Confidential Local Record'})`,
          italics: true,
          font,
          size: 16,
          color: '64748B',
        }),
      ],
    }),
  ];

  const doc = new Document({
    sections: [
      {
        properties: { page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } } },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const tag = learner ? learner.anonymizedCode : 'Blank';
  const filename = `DBE_SIAS_${formType.toUpperCase()}_${tag}_Grade${settings.grade}.docx`;
  saveAs(blob, filename);
  return filename;
}

/* ---------- Customizable School Timetable (.docx Export) ---------- */

const TIMETABLE_DAYS_ORDER: { key: WeekdayKey; en: string; afr: string }[] = [
  { key: 'monday', en: 'Monday', afr: 'Maandag' },
  { key: 'tuesday', en: 'Tuesday', afr: 'Dinsdag' },
  { key: 'wednesday', en: 'Wednesday', afr: 'Woensdag' },
  { key: 'thursday', en: 'Thursday', afr: 'Donderdag' },
  { key: 'friday', en: 'Friday', afr: 'Vrydag' },
];

export async function exportSchoolTimetableDocx(params: {
  timetable: SchoolTimetable;
  settings: AppSettings;
  orientation: 'portrait' | 'landscape';
  ecoInkMode: boolean;
}): Promise<string> {
  const { timetable, settings, orientation, ecoInkMode } = params;
  const font = settings.schoolFontName || DEFAULT_SINGLE_STOREY_FONT;
  const borders = getTableBorders(ecoInkMode);
  const textColor = ecoInkMode ? '000000' : '0F172A';
  const subColor = ecoInkMode ? '000000' : '334155';
  const accentColor = ecoInkMode ? '000000' : '0284C7';
  const hl = settings.languageOfInstruction || 'English';
  const fal = settings.firstAdditionalLanguage || 'Afrikaans';

  const headingText =
    timetable.languageMode === 'bilingual'
      ? `School Timetable / Skoolrooster (${hl} & ${fal})`
      : timetable.languageMode === 'fal'
        ? `Timetable (${fal})`
        : `School Timetable (${hl})`;

  const dayHeader = (d: { en: string; afr: string }) => {
    if (timetable.languageMode === 'bilingual' && (hl === 'Afrikaans' || fal === 'Afrikaans')) {
      return `${d.en} / ${d.afr}`;
    }
    if (timetable.languageMode === 'fal' && fal === 'Afrikaans') {
      return d.afr;
    }
    return d.en;
  };

  const maxSlots = Math.max(
    1,
    ...TIMETABLE_DAYS_ORDER.map((d) => timetable.days[d.key]?.length ?? 0),
  );

  const tableRows: TableRow[] = [
    new TableRow({
      children: TIMETABLE_DAYS_ORDER.map(
        (d) =>
          new TableCell({
            borders,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: dayHeader(d),
                    bold: true,
                    font,
                    size: orientation === 'landscape' ? 19 : 17,
                    color: accentColor,
                  }),
                ],
                spacing: { before: 50, after: 50 },
              }),
            ],
          }),
      ),
    }),
  ];

  for (let rowIdx = 0; rowIdx < maxSlots; rowIdx += 1) {
    tableRows.push(
      new TableRow({
        children: TIMETABLE_DAYS_ORDER.map((d) => {
          const slot = timetable.days[d.key]?.[rowIdx];
          if (!slot) {
            return new TableCell({
              borders,
              children: [new Paragraph({ children: [new TextRun({ text: ' ', font, size: 16 })] })],
            });
          }
          const catTag =
            slot.category === 'break'
              ? '[BREAK] '
              : slot.category === 'dismissal'
                ? '[CLOSING] '
                : slot.category === 'extracurricular'
                  ? '[EXTRA] '
                  : '';
          return new TableCell({
            borders,
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: `${slot.startTime}–${slot.endTime}`,
                    bold: true,
                    font,
                    size: orientation === 'landscape' ? 16 : 15,
                    color: subColor,
                  }),
                ],
                spacing: { before: 35, after: 15 },
              }),
              new Paragraph({
                children: [
                  new TextRun({
                    text: `${catTag}${slot.label}`,
                    bold: true,
                    font,
                    size: orientation === 'landscape' ? 17 : 15,
                    color: textColor,
                  }),
                ],
                spacing: { after: slot.notes ? 15 : 35 },
              }),
              ...(slot.notes.trim()
                ? [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: slot.notes,
                          font,
                          size: 14,
                          color: subColor,
                        }),
                      ],
                      spacing: { after: 35 },
                    }),
                  ]
                : []),
            ],
          });
        }),
      }),
    );
  }

  const isLandscape = orientation === 'landscape';
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: isLandscape
              ? { orientation: PageOrientation.LANDSCAPE, width: 16838, height: 11906 }
              : { orientation: PageOrientation.PORTRAIT, width: 11906, height: 16838 },
            margin: { top: 540, bottom: 540, left: 540, right: 540 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: settings.schoolName || 'Foundation Phase Primary School',
                bold: true,
                font,
                size: 28,
                color: textColor,
              }),
            ],
            spacing: { after: 35 },
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `${headingText} • Grade ${settings.grade} (${settings.className || `${settings.grade}A`}) • ${settings.teacherName || 'Class Teacher'} • Term ${settings.term} ${settings.academicYear}`,
                font,
                size: 19,
                color: subColor,
              }),
            ],
            spacing: { after: 140 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: tableRows,
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 140 },
            children: [
              new TextRun({
                text: `AletheiaTeacher • Grade ${settings.grade}${ecoInkMode ? ' • Eco-Ink B&W' : ''}`,
                italics: true,
                font,
                size: 15,
                color: subColor,
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = `School_Timetable_Grade${settings.grade}_${orientation}${ecoInkMode ? '_EcoInk' : ''}.docx`;
  saveAs(blob, filename);
  return filename;
}

/* ---------- Printable Classroom Wall & Desk Kit (.docx Export) ---------- */

export type WallKitSheetId =
  | 'alphabet'
  | 'number-line'
  | 'days'
  | 'months'
  | 'weather'
  | 'routine';

export type WallKitLanguage = 'en' | 'af' | 'dual';

export interface WallKitContent {
  title: string;
  subtitle: string;
  items: string[];
  columns: number;
}

const WALL_DAYS = [
  ['Monday', 'Maandag'],
  ['Tuesday', 'Dinsdag'],
  ['Wednesday', 'Woensdag'],
  ['Thursday', 'Donderdag'],
  ['Friday', 'Vrydag'],
  ['Saturday', 'Saterdag'],
  ['Sunday', 'Sondag'],
];

const WALL_MONTHS = [
  ['January', 'Januarie'],
  ['February', 'Februarie'],
  ['March', 'Maart'],
  ['April', 'April'],
  ['May', 'Mei'],
  ['June', 'Junie'],
  ['July', 'Julie'],
  ['August', 'Augustus'],
  ['September', 'September'],
  ['October', 'Oktober'],
  ['November', 'November'],
  ['December', 'Desember'],
];

const WALL_WEATHER = [
  ['Sunny', 'Sonnig'],
  ['Partly Cloudy', 'Gedeeltelik Bewolk'],
  ['Cloudy', 'Bewolk'],
  ['Rainy', 'Reënerig'],
  ['Windy', 'Winderig'],
  ['Cold / Cool', 'Koud / Koel'],
];

const WALL_ROUTINE = [
  ['Morning Ring', 'Oggendkring'],
  ['Phonics & Reading', 'Klanke & Lees'],
  ['Mathematics', 'Wiskunde'],
  ['First Break', 'Eerste Pouse'],
  ['Group Guided Reading', 'Begeleide Lees'],
  ['Life Skills', 'Lewensvaardighede'],
  ['Second Break', 'Tweede Pouse'],
  ['Home Time', 'Huistoe-tyd'],
];

function formatPair(pair: string[], lang: WallKitLanguage): string {
  if (lang === 'en') return pair[0];
  if (lang === 'af') return pair[1];
  return pair[0] === pair[1] ? pair[0] : `${pair[0]} / ${pair[1]}`;
}

export function buildClassroomWallKitContent(
  sheet: WallKitSheetId,
  lang: WallKitLanguage,
  grade: FoundationGrade,
): WallKitContent {
  switch (sheet) {
    case 'alphabet': {
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
        .split('')
        .map((u) => `${u}${u.toLowerCase()}`);
      return {
        title:
          lang === 'af'
            ? 'Alfabet-Strokie (Aa–Zz)'
            : lang === 'dual'
              ? 'Alphabet Strip / Alfabet-Strokie (Aa–Zz)'
              : 'Classroom Alphabet Desk Strip (Aa–Zz)',
        subtitle: 'Single-storey Foundation Phase print font (Teachers Pet / ABC Junior Typing)',
        items: letters,
        columns: 7,
      };
    }
    case 'number-line': {
      const maxNum = grade === 1 ? 20 : grade === 2 ? 50 : 100;
      const step = grade === 3 ? 2 : 1;
      const nums: string[] = [];
      for (let n = 0; n <= maxNum; n += step) nums.push(String(n));
      return {
        title:
          lang === 'af'
            ? `Getallelyn (0–${maxNum}) • Graad ${grade}`
            : lang === 'dual'
              ? `Number Line / Getallelyn (0–${maxNum}) • Grade ${grade}`
              : `Desk Number Line (0–${maxNum}) • Grade ${grade}`,
        subtitle: grade === 3 ? 'Skip counting by 2s (0–100)' : `Counting strip 0 to ${maxNum}`,
        items: nums,
        columns: 11,
      };
    }
    case 'days':
      return {
        title:
          lang === 'af'
            ? 'Dae van die Week'
            : lang === 'dual'
              ? 'Days of the Week / Dae van die Week'
              : 'Days of the Week Wall Cards',
        subtitle: 'Cut and laminate for Morning Ring calendar display',
        items: WALL_DAYS.map((p) => formatPair(p, lang)),
        columns: 2,
      };
    case 'months':
      return {
        title:
          lang === 'af'
            ? 'Maande van die Jaar'
            : lang === 'dual'
              ? 'Months of the Year / Maande van die Jaar'
              : 'Months of the Year Wall Cards',
        subtitle: 'Classroom birthday & calendar display cards',
        items: WALL_MONTHS.map((p) => formatPair(p, lang)),
        columns: 3,
      };
    case 'weather':
      return {
        title:
          lang === 'af'
            ? 'Weerkaart-Etikette'
            : lang === 'dual'
              ? 'Weather Labels / Weerkaart-Etikette'
              : 'Morning Ring Weather Chart Labels',
        subtitle: 'Classroom weather board flashcards',
        items: WALL_WEATHER.map((p) => formatPair(p, lang)),
        columns: 2,
      };
    case 'routine':
      return {
        title:
          lang === 'af'
            ? 'Daaglikse Klasroetine-Kaarte'
            : lang === 'dual'
              ? 'Daily Routine Labels / Klasroetine-Kaarte'
              : 'Daily Classroom Routine Labels',
        subtitle: 'Visual timetable cards for the chalkboard or wall rail',
        items: WALL_ROUTINE.map((p) => formatPair(p, lang)),
        columns: 2,
      };
  }
}

export async function exportClassroomWallKitDocx(params: {
  sheet: WallKitSheetId;
  lang: WallKitLanguage;
  grade: FoundationGrade;
  orientation: 'portrait' | 'landscape';
  ecoInkMode: boolean;
  fontFamily?: string;
}): Promise<string> {
  const { sheet, lang, grade, orientation, ecoInkMode, fontFamily } = params;
  const content = buildClassroomWallKitContent(sheet, lang, grade);
  const font = fontFamily || DEFAULT_SINGLE_STOREY_FONT;
  const borders = getTableBorders(ecoInkMode);
  const fg = ecoInkMode ? '000000' : '0F172A';
  const sub = ecoInkMode ? '000000' : '334155';

  const cols = content.columns;
  const rows: TableRow[] = [];
  for (let i = 0; i < content.items.length; i += cols) {
    const slice = content.items.slice(i, i + cols);
    while (slice.length < cols) slice.push('');
    rows.push(
      new TableRow({
        children: slice.map(
          (item) =>
            new TableCell({
              borders,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: item || ' ',
                      bold: true,
                      font,
                      size: cols >= 7 ? 24 : 30,
                      color: fg,
                    }),
                  ],
                  spacing: { before: 110, after: 110 },
                }),
              ],
            }),
        ),
      }),
    );
  }

  const isLandscape = orientation === 'landscape';
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: isLandscape
              ? { orientation: PageOrientation.LANDSCAPE, width: 16838, height: 11906 }
              : { orientation: PageOrientation.PORTRAIT, width: 11906, height: 16838 },
            margin: { top: 540, bottom: 540, left: 540, right: 540 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: content.title,
                bold: true,
                font,
                size: 30,
                color: fg,
              }),
            ],
            spacing: { after: 40 },
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: content.subtitle,
                font,
                size: 18,
                color: sub,
              }),
            ],
            spacing: { after: 160 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows,
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = `Classroom_Kit_${sheet}_${lang.toUpperCase()}_Grade${grade}.docx`;
  saveAs(blob, filename);
  return filename;
}
