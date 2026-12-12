import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import PptxGenJS from 'pptxgenjs';
import { askGeminiCoPilot } from './geminiAssistant';
import type { Learner } from '../types/teacher';

export interface WordSection {
  id: string;
  heading: string;
  body: string;
  bullets: string[];
}

export interface WordDocDraft {
  templateId: string;
  title: string;
  subtitle: string;
  gradeLabel: string;
  groups: string[];
  footerNote: string;
  sections: WordSection[];
}

export interface SlideDraft {
  id: string;
  title: string;
  subtitle: string;
  bullets: string[];
  notes: string;
}

export interface PptxDeckDraft {
  templateId: string;
  title: string;
  subtitle: string;
  gradeLabel: string;
  groups: string[];
  slides: SlideDraft[];
}

export interface WordTemplatePreset {
  id: string;
  name: string;
  badge: string;
  build: (gradeLabel: string, groups: string[]) => WordDocDraft;
}

export interface PptxTemplatePreset {
  id: string;
  name: string;
  badge: string;
  build: (gradeLabel: string, groups: string[]) => PptxDeckDraft;
}

export const WORD_TEMPLATE_PRESETS: WordTemplatePreset[] = [
  {
    id: 'docx-phonics-maths',
    name: 'Differentiated Phonics & Maths Worksheets',
    badge: 'CAPS Worksheet',
    build: (gradeLabel, groups) => ({
      templateId: 'docx-phonics-maths',
      title: `${gradeLabel} Differentiated Phonics & Maths Worksheet`,
      subtitle: 'CAPS Term 1 • sh- / -sh Digraphs, Sight Words & SA Rands and Cents',
      gradeLabel,
      groups,
      footerNote: 'AletheiaTeacher Beta 0.1 • POPIA-Safe Printable (No Learner Names Embedded)',
      sections: [
        {
          id: 'sec-1',
          heading: '1. Phonics Focus: Initial sh- and Final -sh Words',
          body: 'Read each word aloud, circle the "sh" digraph, and write two neat sentences below.',
          bullets: [
            'Initial sh-: ship, shop, shell, shed',
            'Final -sh: fish, dish, wish, brush',
            'Sight Words: she, should, show, was, they, with',
          ],
        },
        {
          id: 'sec-2',
          heading: '2. Mathematics: 0–50 Skip Counting & South African Coins',
          body: 'Use your 0–50 number chart or counters to complete each pattern and coin sum.',
          bullets: [
            'Count in 2s: 12, 14, ___, ___, 20, ___',
            'Count in 5s: 15, 20, ___, ___, 35, ___',
            'Tuck-shop coins: R5 + R2 + R1 = R ____  |  50c + 20c + 10c = ____c',
          ],
        },
        {
          id: 'sec-3',
          heading: `3. Differentiated Extension (${groups.join(' / ') || 'All Groups'})`,
          body: 'Complete the activity matched to your classroom reading and numeracy group.',
          bullets: [
            'Core Practice: Match 4 sh- words to pictures and draw coins to make R6.',
            'Extension Challenge: Write a 3-sentence story about buying a fish at the shop for R8.',
          ],
        },
      ],
    }),
  },
  {
    id: 'docx-parent-letter',
    name: 'Weekly Parent Homework Letter',
    badge: 'Parent Comms',
    build: (gradeLabel, groups) => ({
      templateId: 'docx-parent-letter',
      title: `${gradeLabel} Weekly Parent Homework Letter`,
      subtitle: 'Foundation Phase CAPS Weekly Update & Home Reading Guide',
      gradeLabel,
      groups,
      footerNote: 'Thank you for partnering with us! • AletheiaTeacher Beta 0.1',
      sections: [
        {
          id: 'sec-p1',
          heading: 'Dear Parents and Guardians',
          body: 'Thank you for supporting your child during a busy week of Foundation Phase learning. Below is our CAPS focus for daily 10-minute home practice.',
          bullets: [
            'Phonics to read aloud: ship, shop, shell, fish, dish, wish',
            'Sight words for flashcard review: she, should, show, they, with',
            'Mathematics practice: Counting in 2s and 5s up to 50 and recognising 10c–R5 coins',
          ],
        },
        {
          id: 'sec-p2',
          heading: 'Reminders & DBE Rainbow Workbook',
          body: 'Please ensure your child’s reading bag returns to school every morning.',
          bullets: [
            'Monday–Thursday: 10 minutes of shared reading and sign the reading log.',
            'Friday: Pack PE takkies and a healthy lunchbox for Life Skills.',
          ],
        },
      ],
    }),
  },
  {
    id: 'docx-sias-summary',
    name: 'SNA 1/2 Support Summary (POPIA-Safe)',
    badge: 'POPIA-Safe SIAS',
    build: (gradeLabel, groups) => ({
      templateId: 'docx-sias-summary',
      title: `SIAS SNA 1 / SNA 2 Classroom Support Summary (${gradeLabel})`,
      subtitle: 'POPIA-Compliant Template • Use Anonymized Learner Codes Only',
      gradeLabel,
      groups,
      footerNote: 'POPIA Shield Active — Do not upload learner names or ID numbers to cloud drives.',
      sections: [
        {
          id: 'sec-s1',
          heading: '1. Anonymized Learner Reference & Context',
          body: 'Record only the anonymized classroom reference code (e.g., L-2B-00) when sharing templates with SBST.',
          bullets: [
            'Learner Reference Code: [Enter Code]',
            `Classroom Support Group: ${groups.join(', ') || 'Foundation Phase'}`,
            'SIAS Stage: ☐ SNA 1 (Teacher Support)   ☐ SNA 2 (SBST Review)',
          ],
        },
        {
          id: 'sec-s2',
          heading: '2. Classroom Differentiation & Curriculum Scaffolding',
          body: 'Document practical Foundation Phase accommodations trialled in class.',
          bullets: [
            'Seating & Sensory: Front-row chalkboard seating and visual routine cards.',
            'Literacy / Numeracy: 17mm enlarged writing strips, phonics letter tiles, and 0–50 desk number line.',
            'Review Date & Parent Consultation: ________________________',
          ],
        },
      ],
    }),
  },
];

export const PPTX_TEMPLATE_PRESETS: PptxTemplatePreset[] = [
  {
    id: 'pptx-morning-ring',
    name: 'Morning Ring Interactive Deck',
    badge: 'Projector Deck',
    build: (gradeLabel, groups) => ({
      templateId: 'pptx-morning-ring',
      title: `${gradeLabel} Morning Ring Interactive Deck`,
      subtitle: 'South African Foundation Phase • Daily Projector Board',
      gradeLabel,
      groups,
      slides: [
        {
          id: 'sl-1',
          title: `Good Morning, ${gradeLabel}!`,
          subtitle: 'Morning Ring • Register, Calendar & Weather Talk',
          bullets: [
            'What day of the week is it today?',
            'Look outside: Is it Sunny, Cloudy, Windy, or Rainy?',
            'Count together: How many school days have we completed?',
          ],
          notes: 'Project on the classroom board while learners settle on the mat.',
        },
        {
          id: 'sl-2',
          title: 'Today’s Phonics: sh- and -sh',
          subtitle: 'Clap the sounds and blend aloud!',
          bullets: [
            'Beginning sh-: ship • shop • shell • shed',
            'Ending -sh: fish • dish • wish • brush',
            'Sight Words: she • should • show • they • with',
          ],
          notes: 'Have Lions, Zebras, and Springboks take turns reading a row aloud.',
        },
        {
          id: 'sl-3',
          title: 'Mental Maths Warm-Up (0–50 & SA Coins)',
          subtitle: 'Skip counting in 2s and 5s + Tuck-Shop Totals',
          bullets: [
            'Count in 2s together: 2, 4, 6, 8, 10 … up to 30!',
            'Count in 5s together: 5, 10, 15, 20 … up to 50!',
            'Quick coin check: R5 + R2 + R1 = ?',
          ],
          notes: 'Hold up oversized play coins for visual recognition.',
        },
        {
          id: 'sl-4',
          title: 'Mat Rotation Groups',
          subtitle: `Active Groups: ${groups.join(' • ') || 'All Learners'}`,
          bullets: [
            'Group 1 (Mat with Teacher): Guided reading & phonics tiles',
            'Group 2 (Tables): DBE Rainbow Workbook practice pages',
            'Group 3 (Station): SA Coin sorting & skip-counting cards',
          ],
          notes: 'Set the 15-minute rotation timer on the Morning Ring dashboard.',
        },
      ],
    }),
  },
  {
    id: 'pptx-flashcards-deck',
    name: 'Phonics & Maths Flashcard Slide Deck',
    badge: 'Flashcards',
    build: (gradeLabel, groups) => ({
      templateId: 'pptx-flashcards-deck',
      title: `${gradeLabel} Phonics & Maths Flashcard Deck`,
      subtitle: 'High-Contrast Whole-Class Drill Slides',
      gradeLabel,
      groups,
      slides: [
        {
          id: 'fl-1',
          title: 'sh- Digraph Flash Drill',
          subtitle: 'Read the word before the timer clicks!',
          bullets: ['ship', 'shop', 'shell', 'shed'],
          notes: 'Point randomly to check decoding rather than memorised order.',
        },
        {
          id: 'fl-2',
          title: '-sh Final Digraph Drill',
          subtitle: 'Listen for the /sh/ sound at the end',
          bullets: ['fish', 'dish', 'wish', 'brush'],
          notes: 'Ask learners to use one word in a full oral sentence.',
        },
        {
          id: 'fl-3',
          title: 'South African Coin Quick-Fire',
          subtitle: 'Call out the total in Rands or cents',
          bullets: ['R2 + R2 = R4', 'R5 + R1 = R6', '50c + 20c = 70c', '20c + 20c + 10c = 50c'],
          notes: 'Scaffold with real or play coins for learners needing concrete support.',
        },
      ],
    }),
  },
];

function sanitizeFilename(title: string): string {
  return title
    .replace(/[^a-zA-Z0-9\s-_]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 64);
}

export async function exportWordDocument(draft: WordDocDraft): Promise<void> {
  const children: (Paragraph | Table)[] = [
    new Paragraph({
      text: draft.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: draft.subtitle,
          color: '334155',
          size: 22,
        }),
      ],
      spacing: { after: 200 },
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: {
                top: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
                bottom: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
                left: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
                right: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
              },
              children: [new Paragraph({ text: 'Name: ________________________' })],
            }),
            new TableCell({
              borders: {
                top: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
                bottom: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
                left: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
                right: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
              },
              children: [new Paragraph({ text: `Class: ${draft.gradeLabel}` })],
            }),
            new TableCell({
              borders: {
                top: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
                bottom: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
                left: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
                right: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
              },
              children: [
                new Paragraph({
                  text: `Groups: ${draft.groups.join(', ') || 'All'}`,
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({ text: '', spacing: { after: 160 } }),
  ];

  for (const section of draft.sections) {
    children.push(
      new Paragraph({
        text: section.heading,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 80 },
      }),
    );

    if (section.body.trim()) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: section.body, size: 22 })],
          spacing: { after: 100 },
        }),
      );
    }

    for (const bullet of section.bullets) {
      if (!bullet.trim()) continue;
      children.push(
        new Paragraph({
          text: bullet,
          bullet: { level: 0 },
          spacing: { after: 60 },
        }),
      );
    }
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 320 },
      children: [
        new TextRun({
          text: draft.footerNote,
          italics: true,
          size: 18,
          color: '64748B',
        }),
      ],
    }),
  );

  const doc = new Document({
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `${sanitizeFilename(draft.title) || 'AletheiaTeacher_Document'}.docx`);
}

export async function exportPowerPointDeck(draft: PptxDeckDraft): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'AletheiaTeacher Beta 0.1';
  pptx.title = draft.title;

  // Title Slide
  const cover = pptx.addSlide();
  cover.background = { color: 'E9EEF5' };
  cover.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: '100%',
    h: 0.25,
    fill: { color: '0284C7' },
  });
  cover.addText(draft.title, {
    x: 0.7,
    y: 1.7,
    w: 8.6,
    h: 1.2,
    fontSize: 32,
    bold: true,
    color: '0F172A',
  });
  cover.addText(draft.subtitle, {
    x: 0.7,
    y: 3.0,
    w: 8.6,
    h: 0.7,
    fontSize: 18,
    color: '334155',
  });
  cover.addText(
    `${draft.gradeLabel}  •  Groups: ${draft.groups.join(', ') || 'All'}  •  AletheiaTeacher Beta 0.1`,
    {
      x: 0.7,
      y: 4.7,
      w: 8.6,
      h: 0.4,
      fontSize: 12,
      bold: true,
      color: '0284C7',
    },
  );

  // Content Slides
  draft.slides.forEach((slideItem, idx) => {
    const slide = pptx.addSlide();
    slide.background = { color: 'F4F7FB' };
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: '100%',
      h: 0.9,
      fill: { color: 'E2E8F0' },
    });
    slide.addText(slideItem.title, {
      x: 0.55,
      y: 0.18,
      w: 8.2,
      h: 0.55,
      fontSize: 22,
      bold: true,
      color: '0F172A',
    });
    slide.addText(`Slide ${idx + 1}`, {
      x: 8.8,
      y: 0.24,
      w: 0.9,
      h: 0.4,
      fontSize: 11,
      bold: true,
      color: '0284C7',
      align: 'right',
    });

    if (slideItem.subtitle.trim()) {
      slide.addText(slideItem.subtitle, {
        x: 0.6,
        y: 1.05,
        w: 8.8,
        h: 0.45,
        fontSize: 14,
        bold: true,
        color: 'A21CAF',
      });
    }

    const bulletLines = slideItem.bullets
      .filter((b) => b.trim())
      .map((text) => ({
        text,
        options: { bullet: true, breakLine: true, fontSize: 18, color: '0F172A' },
      }));

    if (bulletLines.length > 0) {
      slide.addText(bulletLines, {
        x: 0.7,
        y: 1.65,
        w: 8.6,
        h: 3.4,
        valign: 'top',
        paraSpaceAfter: 12,
      });
    }

    if (slideItem.notes.trim()) {
      slide.addNotes(slideItem.notes);
    }
  });

  await pptx.writeFile({
    fileName: `${sanitizeFilename(draft.title) || 'AletheiaTeacher_Deck'}.pptx`,
  });
}

export async function generateWordDraftWithGemini(
  prompt: string,
  gradeLabel: string,
  groups: string[],
  learners: Learner[],
): Promise<{ draft: WordDocDraft; mode: 'live' | 'offline'; redacted: number }> {
  const result = await askGeminiCoPilot(
    `Create a concise South African Foundation Phase CAPS Word worksheet for ${gradeLabel} (${groups.join(', ')}) on: ${prompt}. Provide clear classroom activities.`,
    learners,
  );

  const lines = result.reply
    .split('\n')
    .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean);

  const draft: WordDocDraft = {
    templateId: 'gemini-generated',
    title: `${gradeLabel}: ${prompt.slice(0, 56)}`,
    subtitle: `Generated with Gemini (${result.mode === 'live' ? 'Live API' : 'Offline CAPS'}) • POPIA-Safe`,
    gradeLabel,
    groups,
    footerNote: 'Generated in AletheiaTeacher Beta 0.1 Document Studio',
    sections: [
      {
        id: `gsec-${Date.now()}-1`,
        heading: '1. Warm-Up & Classroom Introduction',
        body: lines[0] ?? `CAPS Foundation Phase warm-up focused on ${prompt}.`,
        bullets: lines.slice(1, 4).length
          ? lines.slice(1, 4)
          : ['Read key vocabulary aloud together on the mat.', 'Check prior knowledge with concrete counters or flashcards.'],
      },
      {
        id: `gsec-${Date.now()}-2`,
        heading: `2. Guided Practice (${groups.join(' / ') || 'All Groups'})`,
        body: 'Complete the differentiated CAPS activity below.',
        bullets: lines.slice(4, 8).length
          ? lines.slice(4, 8)
          : [
              'Core task: Complete the guided worksheet questions neatly.',
              'Support scaffold: Use visual word bank and desk number line.',
              'Extension: Write an extra sentence or solve a bonus word problem.',
            ],
      },
    ],
  };

  return { draft, mode: result.mode, redacted: result.replacementsCount };
}

export async function generateDeckDraftWithGemini(
  prompt: string,
  gradeLabel: string,
  groups: string[],
  learners: Learner[],
): Promise<{ draft: PptxDeckDraft; mode: 'live' | 'offline'; redacted: number }> {
  const result = await askGeminiCoPilot(
    `Create a 3-slide South African Foundation Phase CAPS PowerPoint classroom deck for ${gradeLabel} (${groups.join(', ')}) on: ${prompt}.`,
    learners,
  );

  const lines = result.reply
    .split('\n')
    .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean);

  const draft: PptxDeckDraft = {
    templateId: 'gemini-generated',
    title: `${gradeLabel} Deck: ${prompt.slice(0, 48)}`,
    subtitle: `Generated with Gemini (${result.mode === 'live' ? 'Live API' : 'Offline CAPS'})`,
    gradeLabel,
    groups,
    slides: [
      {
        id: `gsl-${Date.now()}-1`,
        title: `Let’s Explore: ${prompt.slice(0, 42)}`,
        subtitle: `${gradeLabel} • Whole-Class Mat Introduction`,
        bullets: lines.slice(0, 3).length
          ? lines.slice(0, 3)
          : ['Greet the class and introduce today’s CAPS goal.', 'Review key words and concrete examples together.'],
        notes: 'Use this slide during whole-class mat introduction.',
      },
      {
        id: `gsl-${Date.now()}-2`,
        title: 'Guided Practice & Examples',
        subtitle: 'Work through examples together on the board',
        bullets: lines.slice(3, 6).length
          ? lines.slice(3, 6)
          : ['Model one example step-by-step.', 'Invite volunteers to answer aloud.'],
        notes: 'Check understanding before splitting into ability groups.',
      },
      {
        id: `gsl-${Date.now()}-3`,
        title: 'Group Rotations & Wrap-Up',
        subtitle: `Groups: ${groups.join(' • ') || 'All Learners'}`,
        bullets: [
          'Teacher Mat: Targeted scaffolding and oral check',
          'Desk Activity: DBE Rainbow Workbook or printed worksheet',
          'Reflection: Share one thing you learned today!',
        ],
        notes: 'Start the Morning Ring rotation timer for 15 minutes.',
      },
    ],
  };

  return { draft, mode: result.mode, redacted: result.replacementsCount };
}
