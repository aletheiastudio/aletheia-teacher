import * as XLSX from 'xlsx';
import type { FoundationGrade, Learner } from '../types/teacher';

export interface CemisConfig {
  emisNumber: string;
  grade: FoundationGrade;
  academicYear: number;
  term: 1 | 2 | 3 | 4;
}

export interface CemisColumnMapping {
  cemisNumber: string;
  lastName: string;
  firstName: string;
  homeLanguage: string;
  fal: string;
  mathematics: string;
  lifeSkills: string;
  daysAbsent: string;
}

export const DEFAULT_CEMIS_MAPPING: CemisColumnMapping = {
  cemisNumber: 'CEMIS_Learner_No',
  lastName: 'Surname',
  firstName: 'First_Name',
  homeLanguage: 'HL_Level_1_7',
  fal: 'FAL_Level_1_7',
  mathematics: 'Maths_Level_1_7',
  lifeSkills: 'LifeSkills_Level_1_7',
  daysAbsent: 'Days_Absent',
};

export interface CemisValidationItem {
  id: string;
  status: 'pass' | 'warning' | 'error';
  label: string;
  detail: string;
}

export async function parseCemisTemplateHeaders(file: File): Promise<{
  headers: string[];
  suggestedMapping: CemisColumnMapping;
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 });
  const headers = (rows[0] ?? [])
    .map((h) => String(h ?? '').trim())
    .filter(Boolean);

  const pick = (patterns: RegExp[], fallback: string) =>
    headers.find((h) => patterns.some((p) => p.test(h))) ?? fallback;

  return {
    headers,
    suggestedMapping: {
      cemisNumber: pick([/cemis/i, /emis/i, /accession/i, /learner.*no/i], DEFAULT_CEMIS_MAPPING.cemisNumber),
      lastName: pick([/surname/i, /last/i], DEFAULT_CEMIS_MAPPING.lastName),
      firstName: pick([/first/i, /^name$/i], DEFAULT_CEMIS_MAPPING.firstName),
      homeLanguage: pick([/home.*lang/i, /\bhl\b/i, /english/i], DEFAULT_CEMIS_MAPPING.homeLanguage),
      fal: pick([/fal/i, /additional/i], DEFAULT_CEMIS_MAPPING.fal),
      mathematics: pick([/math/i, /num/i], DEFAULT_CEMIS_MAPPING.mathematics),
      lifeSkills: pick([/life/i, /\bls\b/i], DEFAULT_CEMIS_MAPPING.lifeSkills),
      daysAbsent: pick([/absent/i, /attend/i], DEFAULT_CEMIS_MAPPING.daysAbsent),
    },
  };
}

export function validateCemisReadiness(
  learners: Learner[],
  config: CemisConfig,
): CemisValidationItem[] {
  const items: CemisValidationItem[] = [];

  // 1. EMIS Number check
  const emisTrim = config.emisNumber.trim();
  if (!emisTrim) {
    items.push({
      id: 'emis',
      status: 'error',
      label: 'School EMIS Number Missing',
      detail: 'Enter your Western Cape School EMIS number before exporting to CEMIS.',
    });
  } else if (!/^\d{6,10}$/.test(emisTrim)) {
    items.push({
      id: 'emis',
      status: 'warning',
      label: 'Check School EMIS Format',
      detail: `EMIS "${emisTrim}" is non-standard (typically 9 digits in WCED CEMIS).`,
    });
  } else {
    items.push({
      id: 'emis',
      status: 'pass',
      label: 'School EMIS Verified',
      detail: `EMIS ${emisTrim} • Academic Year ${config.academicYear} • Term ${config.term}`,
    });
  }

  // 2. Roster count
  if (learners.length === 0) {
    items.push({
      id: 'roster',
      status: 'error',
      label: 'Class List Empty',
      detail: 'Add or import learners in Class List before exporting CEMIS files.',
    });
    return items;
  }

  // 3. Missing CEMIS IDs
  const missingCemis = learners.filter((l) => !(l.cemisNumber ?? '').trim());
  if (missingCemis.length > 0) {
    items.push({
      id: 'missing-cemis',
      status: 'warning',
      label: `${missingCemis.length} Learner(s) Missing CEMIS Number`,
      detail: `Example: ${missingCemis
        .slice(0, 3)
        .map((l) => `${l.firstName} ${l.lastName}`)
        .join(', ')}. Add CEMIS numbers in Class List for exact matching.`,
    });
  } else {
    items.push({
      id: 'missing-cemis',
      status: 'pass',
      label: 'All Learner CEMIS Numbers Present',
      detail: `${learners.length} of ${learners.length} learners have CEMIS IDs.`,
    });
  }

  // 4. Uncaptured marks
  const invalidMarks = learners.filter(
    (l) =>
      !l.ratings.homeLanguage ||
      !l.ratings.fal ||
      !l.ratings.mathematics ||
      !l.ratings.lifeSkills,
  );
  if (invalidMarks.length > 0) {
    items.push({
      id: 'marks',
      status: 'error',
      label: `${invalidMarks.length} Learner(s) Have Uncaptured Term Marks`,
      detail: 'Capture all 4 Foundation Phase 1–7 ratings before final R&R export.',
    });
  } else {
    items.push({
      id: 'marks',
      status: 'pass',
      label: 'All 7-Point Term Marks Captured',
      detail: 'Home Language, FAL, Mathematics, and Life Skills ratings are complete.',
    });
  }

  // 5. Grade mismatch
  const gradeMismatch = learners.filter((l) => l.grade !== config.grade);
  if (gradeMismatch.length > 0) {
    items.push({
      id: 'grade-mismatch',
      status: 'warning',
      label: `${gradeMismatch.length} Learner(s) Tagged With Different Grade`,
      detail: `Selected CEMIS export grade is Grade ${config.grade}. Export will tag rows with Grade ${config.grade}.`,
    });
  } else {
    items.push({
      id: 'grade-mismatch',
      status: 'pass',
      label: `Grade ${config.grade} Alignment Confirmed`,
      detail: `All learners match Grade ${config.grade} • Term ${config.term}.`,
    });
  }

  return items;
}

export function buildCemisAttendanceCsv(learners: Learner[], config: CemisConfig): string {
  const header = [
    'EMIS_No',
    'Academic_Year',
    'Term',
    'Grade',
    'CEMIS_Learner_No',
    'Surname',
    'First_Name',
    'Days_Present',
    'Days_Absent',
    'Days_Late',
  ].join(',');

  const rows = learners.map((l) =>
    [
      config.emisNumber || 'UNSET',
      config.academicYear,
      config.term,
      config.grade,
      l.cemisNumber || l.anonymizedCode,
      l.lastName,
      l.firstName,
      l.attendance.termDaysPresent,
      l.attendance.termDaysAbsent,
      l.attendance.termDaysLate,
    ].join(','),
  );

  return [header, ...rows].join('\n');
}

export function buildCemisMarksCsv(
  learners: Learner[],
  config: CemisConfig,
  mapping: CemisColumnMapping,
): string {
  const header = [
    'EMIS_No',
    'Academic_Year',
    'Term',
    'Grade',
    mapping.cemisNumber,
    mapping.lastName,
    mapping.firstName,
    mapping.homeLanguage,
    mapping.fal,
    mapping.mathematics,
    mapping.lifeSkills,
    mapping.daysAbsent,
  ].join(',');

  const rows = learners.map((l) =>
    [
      config.emisNumber || 'UNSET',
      config.academicYear,
      config.term,
      config.grade,
      l.cemisNumber || l.anonymizedCode,
      l.lastName,
      l.firstName,
      l.ratings.homeLanguage,
      l.ratings.fal,
      l.ratings.mathematics,
      l.ratings.lifeSkills,
      l.attendance.termDaysAbsent,
    ].join(','),
  );

  return [header, ...rows].join('\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
