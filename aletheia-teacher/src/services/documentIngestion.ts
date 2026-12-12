import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { anonymizePromptForAI, askGeminiCoPilot } from './geminiAssistant';
import type { FoundationGrade, Learner } from '../types/teacher';

export type UploadSlotKey = 'planning' | 'marks' | 'worksheets' | 'sias';

export interface UploadedDocEntry {
  slot: UploadSlotKey;
  file: File;
}

export interface IngestedSchoolData {
  capsTheme: string;
  phonicsWords: string[];
  sightWords: string[];
  assessmentColumns: string[];
  abilityGroups: string[];
  schoolFonts: string[];
  parsedFilesCount: number;
  piiScrubbedCount: number;
  extractionMode: 'live' | 'offline';
  summaryNote: string;
}

async function parseSingleFile(file: File): Promise<{ text: string; isFont: boolean }> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.ttf') || lowerName.endsWith('.otf')) {
    return { text: '', isFont: true };
  }

  if (lowerName.endsWith('.docx')) {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return { text: result.value ?? '', isFont: false };
  }

  if (
    lowerName.endsWith('.xlsx') ||
    lowerName.endsWith('.xls') ||
    lowerName.endsWith('.csv')
  ) {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const sheetsText = workbook.SheetNames.slice(0, 3)
      .map((name) => {
        const sheet = workbook.Sheets[name];
        return `--- Sheet: ${name} ---\n${XLSX.utils.sheet_to_csv(sheet)}`;
      })
      .join('\n');
    return { text: sheetsText, isFont: false };
  }

  // Fallback for .txt, .md, .json
  const text = await file.text();
  return { text, isFont: false };
}

function scrubExtraPii(text: string): { cleaned: string; count: number } {
  let count = 0;
  let cleaned = text.replace(/\b\d{13}\b/g, () => {
    count += 1;
    return '[SA_ID_REDACTED]';
  });
  cleaned = cleaned.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, () => {
    count += 1;
    return '[EMAIL_REDACTED]';
  });
  cleaned = cleaned.replace(/\b0\d{2}[\s-]?\d{3}[\s-]?\d{4}\b/g, () => {
    count += 1;
    return '[PHONE_REDACTED]';
  });
  return { cleaned, count };
}

function extractHeuristicList(text: string, fallback: string[]): string[] {
  const words = text
    .split(/[^a-zA-Z-]+/)
    .map((w) => w.trim().toLowerCase())
    .filter((w) => w.length >= 2 && w.length <= 8);

  const digraphs = Array.from(
    new Set(words.filter((w) => /(sh|ch|th|oo|ee|ai|oa)/i.test(w))),
  ).slice(0, 8);

  return digraphs.length >= 3 ? digraphs : fallback;
}

export async function ingestSchoolDocuments(
  uploads: UploadedDocEntry[],
  grade: FoundationGrade,
  learners: Learner[],
): Promise<IngestedSchoolData> {
  const schoolFonts: string[] = [];
  const extractedSnippets: string[] = [];
  let piiScrubbedCount = 0;

  for (const item of uploads) {
    try {
      const parsed = await parseSingleFile(item.file);
      if (parsed.isFont) {
        schoolFonts.push(item.file.name);
        continue;
      }
      const extra = scrubExtraPii(parsed.text.slice(0, 4000));
      const popia = anonymizePromptForAI(extra.cleaned, learners);
      piiScrubbedCount += extra.count + popia.replacementsCount;
      extractedSnippets.push(`[${item.slot.toUpperCase()} — ${item.file.name}]\n${popia.sanitizedPrompt}`);
    } catch {
      extractedSnippets.push(`[${item.slot.toUpperCase()} — ${item.file.name}] (Metadata recorded)`);
    }
  }

  const combinedText = extractedSnippets.join('\n\n');

  const defaultByGrade: Record<
    FoundationGrade,
    { theme: string; phonics: string[]; sight: string[] }
  > = {
    1: {
      theme: 'Me, My Family & My School',
      phonics: ['cat', 'sat', 'mat', 'pin', 'tin', 'sun'],
      sight: ['the', 'and', 'is', 'my', 'we', 'see'],
    },
    2: {
      theme: 'Everyone is Special & Healthy Habits',
      phonics: ['ship', 'shop', 'shell', 'fish', 'dish', 'wish'],
      sight: ['she', 'should', 'show', 'was', 'they', 'with'],
    },
    3: {
      theme: 'About Me, Rights & Responsibilities',
      phonics: ['train', 'bright', 'stream', 'float', 'clean', 'speech'],
      sight: ['because', 'before', 'different', 'always', 'together', 'through'],
    },
  };

  const defaults = defaultByGrade[grade];
  let extractionMode: 'live' | 'offline' = 'offline';
  let capsTheme = defaults.theme;
  let phonicsWords = combinedText
    ? extractHeuristicList(combinedText, defaults.phonics)
    : defaults.phonics;
  let sightWords = defaults.sight;
  let assessmentColumns = [
    'Home Language (1–7)',
    'First Additional Language (1–7)',
    'Mathematics (1–7)',
    'Life Skills (1–7)',
  ];
  let abilityGroups = ['Lions', 'Zebras', 'Springboks'];

  if (combinedText.trim().length > 0) {
    const prompt = `Extract South African Grade ${grade} Foundation Phase CAPS metadata from these POPIA-scrubbed school documents and reply with valid JSON only using keys: capsTheme (string), phonicsWords (string[]), sightWords (string[]), assessmentColumns (string[]), abilityGroups (string[]).\n\n${combinedText.slice(
      0,
      3500,
    )}`;

    const aiResponse = await askGeminiCoPilot(prompt, learners);
    extractionMode = aiResponse.mode;
    piiScrubbedCount += aiResponse.replacementsCount;

    if (aiResponse.mode === 'live') {
      try {
        const jsonMatch = aiResponse.reply.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsedJson = JSON.parse(jsonMatch[0]) as Partial<IngestedSchoolData>;
          if (parsedJson.capsTheme) capsTheme = parsedJson.capsTheme;
          if (Array.isArray(parsedJson.phonicsWords) && parsedJson.phonicsWords.length > 0) {
            phonicsWords = parsedJson.phonicsWords.slice(0, 12);
          }
          if (Array.isArray(parsedJson.sightWords) && parsedJson.sightWords.length > 0) {
            sightWords = parsedJson.sightWords.slice(0, 12);
          }
          if (
            Array.isArray(parsedJson.assessmentColumns) &&
            parsedJson.assessmentColumns.length > 0
          ) {
            assessmentColumns = parsedJson.assessmentColumns.slice(0, 8);
          }
          if (Array.isArray(parsedJson.abilityGroups) && parsedJson.abilityGroups.length > 0) {
            abilityGroups = parsedJson.abilityGroups.slice(0, 6);
          }
        }
      } catch {
        // Keep heuristic defaults if JSON parsing fails
      }
    }
  }

  return {
    capsTheme,
    phonicsWords,
    sightWords,
    assessmentColumns,
    abilityGroups,
    schoolFonts,
    parsedFilesCount: uploads.length,
    piiScrubbedCount,
    extractionMode,
    summaryNote:
      uploads.length > 0
        ? `Parsed ${uploads.length} school file${uploads.length > 1 ? 's' : ''} locally with POPIA Shield (${piiScrubbedCount} personal identifiers scrubbed).`
        : `Prepared clean Grade ${grade} CAPS Foundation Phase baseline ready for your edits.`,
  };
}
