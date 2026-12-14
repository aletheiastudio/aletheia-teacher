import { getGradeCapsBundle } from '../data/capsCurriculum';
import {
  SEED_CLASS_CONTEXT,
  SEED_DRIVE_FOLDERS,
  SEED_LEARNERS_GRADE_2B,
} from '../mock-data/seedGrade2';
import {
  setStoredGeminiModel,
  setStoredPopiaAnonymize,
} from './geminiAssistant';
import type {
  AbilityGroup,
  AppSettings,
  AtpTermMilestone,
  AttendanceStatus,
  BetaFeedbackNote,
  BirthdayHighlight,
  CapsRating,
  CapsWeekPlan,
  ClassContext,
  ClassroomHelperState,
  CustomFieldDef,
  DashboardSummary,
  DriveFolder,
  DriveSyncSummary,
  FoundationGrade,
  GuidedReadingGroupLog,
  HelperDutyRole,
  Learner,
  LearnerFilter,
  OnboardingPayload,
  RotationStation,
  SchoolTimetable,
  SiasNote,
  SubjectKey,
  TeacherDataProvider,
  TeacherProfile,
  TimetableSlot,
  WeekdayKey,
} from '../types/teacher';

export const APP_VERSION_LABEL = 'Beta 0.2.8';
export const APP_SEMVER = '0.2.0-beta.8';
export const DEFAULT_R2_UPDATE_URL =
  (import.meta.env.VITE_R2_PUBLIC_URL as string | undefined)?.trim() ||
  'https://pub-458d3130792a4c6f8b8bb1a59c802964.r2.dev/AletheiaTeacher';
export const IS_DEMO_MODE =
  (import.meta.env.VITE_DEMO_MODE as string | undefined)?.toLowerCase() !== 'false';

export const WORKSPACE_CHANGE_EVENT = 'aletheia-workspace-changed';

const PROFILE_STORAGE_KEY = 'aletheia-teacher-profile-v1';
const SETTINGS_STORAGE_KEY = 'aletheia-settings-v2';
const CUSTOM_FIELDS_STORAGE_KEY = 'aletheia-custom-fields-v1';
const LEARNERS_STORAGE_KEY = 'aletheia-learners-v2';
const CLEAN_STATE_STORAGE_KEY = 'aletheia-clean-workspace-v2';
const FEEDBACK_STORAGE_KEY = 'aletheia-beta-feedback-v1';
const ROTATION_STATIONS_STORAGE_KEY = 'aletheia-rotation-stations-v1';
const SCHOOL_TIMETABLE_STORAGE_KEY = 'aletheia-school-timetable-v1';
const GUIDED_READING_LOGS_STORAGE_KEY = 'aletheia-guided-reading-logs-v1';
const ATP_MILESTONES_STORAGE_KEY = 'aletheia-atp-milestones-v1';
const SAMPLE_MODE_STORAGE_KEY = 'aletheia-sample-classroom-active-v1';

export function createDefaultAtpMilestones(): AtpTermMilestone[] {
  const specs: Array<{ term: 1 | 2 | 3 | 4; subject: SubjectKey; title: string; done?: boolean }> = [
    // Term 1
    { term: 1, subject: 'homeLanguage', title: 'Phonics digraphs & Group Guided Reading baseline', done: true },
    { term: 1, subject: 'fal', title: 'Oral greetings, classroom vocabulary & shared reading', done: true },
    { term: 1, subject: 'mathematics', title: 'Number range, skip counting (2s/5s) & SA coins', done: true },
    { term: 1, subject: 'lifeSkills', title: 'Personal identity, healthy habits & Beginning Knowledge', done: true },
    // Term 2
    { term: 2, subject: 'homeLanguage', title: 'Vowel digraphs, sight-word fluency & 3-sentence writing', done: false },
    { term: 2, subject: 'fal', title: 'Picture-story sequencing & high-frequency FAL words', done: false },
    { term: 2, subject: 'mathematics', title: 'Addition/subtraction strategies, doubling & halving', done: false },
    { term: 2, subject: 'lifeSkills', title: 'Seasons, animals & community helpers', done: false },
    // Term 3
    { term: 3, subject: 'homeLanguage', title: 'Blends, comprehension questions & creative paragraph', done: false },
    { term: 3, subject: 'fal', title: 'Short dialogues, phonics transfer & guided sentences', done: false },
    { term: 3, subject: 'mathematics', title: 'Repeated addition, sharing, time & 2D/3D shapes', done: false },
    { term: 3, subject: 'lifeSkills', title: 'Transport, road safety & water conservation', done: false },
    // Term 4
    { term: 4, subject: 'homeLanguage', title: 'Term 4 phonics consolidation & independent reading check', done: false },
    { term: 4, subject: 'fal', title: 'Oral presentation & end-of-year FAL vocabulary check', done: false },
    { term: 4, subject: 'mathematics', title: 'Word problems, SA Rands/cents change & data handling', done: false },
    { term: 4, subject: 'lifeSkills', title: 'Our country South Africa, festivals & year-end reflection', done: false },
  ];
  return specs.map((s, idx) => ({
    id: `atp-t${s.term}-${s.subject}-${idx}`,
    term: s.term,
    subject: s.subject,
    title: s.title,
    completed: Boolean(s.done),
  }));
}

export function createDefaultGuidedReadingLogs(groups: string[]): GuidedReadingGroupLog[] {
  const now = new Date().toISOString();
  return groups.map((groupName, idx) => ({
    groupName,
    currentReader:
      idx === 0
        ? 'The Big Red Ship (Decodable Book 4)'
        : idx === 1
          ? 'Fish in the Dish (DBE Reader)'
          : 'Sun and Fun (Phonics Starter)',
    readerLevel:
      idx === 0
        ? 'Level 8 (Turquoise)'
        : idx === 1
          ? 'Level 5 (Green)'
          : 'Level 2 (Red)',
    phonicsFocus:
      idx === 0
        ? 'Initial & final sh- / ch- digraphs + fluency'
        : idx === 1
          ? 'Blending CVC & sh- words + sight words'
          : 'Jolly Phonics Group 1–3 sound-letter blending',
    observationNotes: '',
    updatedAt: now,
  }));
}

export function createDefaultRotationStations(): RotationStation[] {
  return [
    {
      id: 'st-reading-mat',
      title: 'Reading Mat',
      badge: 'Teacher-Led',
      detail: 'Group Guided Reading • Decodable reader & comprehension',
      accent: 'primary',
    },
    {
      id: 'st-dbe-workbook',
      title: 'DBE Workbook',
      badge: 'Independent',
      detail: 'DBE Rainbow Workbook term practice pages',
      accent: 'success',
    },
    {
      id: 'st-phonics-sight',
      title: 'Phonics & Sight Words',
      badge: 'Word Work',
      detail: 'Jolly Phonics flashcards, blending & mini whiteboards',
      accent: 'secondary',
    },
    {
      id: 'st-maths-games',
      title: 'Maths Games',
      badge: 'Hands-On',
      detail: 'Counters, skip counting & South African Rands and cents',
      accent: 'warm',
    },
  ];
}

function buildStandardWeekdaySlots(isFriday: boolean, dayPrefix: string): TimetableSlot[] {
  const base: TimetableSlot[] = [
    {
      id: `${dayPrefix}-1`,
      startTime: '07:45',
      endTime: '08:00',
      label: 'Morning Arrival & Register',
      category: 'arrival',
      notes: 'Unpack bags, hand in homework books, mark attendance',
    },
    {
      id: `${dayPrefix}-2`,
      startTime: '08:00',
      endTime: '08:30',
      label: 'Morning Ring & Calendar Talk',
      category: 'lesson',
      notes: 'Weather chart, birthdays, Life Skills theme discussion',
    },
    {
      id: `${dayPrefix}-3`,
      startTime: '08:30',
      endTime: '09:30',
      label: 'Home Language & Phonics',
      category: 'lesson',
      notes: 'Jolly Phonics, handwriting, and shared reading',
    },
    {
      id: `${dayPrefix}-4`,
      startTime: '09:30',
      endTime: '10:00',
      label: 'First Break',
      category: 'break',
      notes: 'Playground supervision & healthy snack',
    },
    {
      id: `${dayPrefix}-5`,
      startTime: '10:00',
      endTime: '11:00',
      label: 'Mathematics',
      category: 'lesson',
      notes: 'Mental maths warm-up, concrete apparatus & DBE Workbook',
    },
    {
      id: `${dayPrefix}-6`,
      startTime: '11:00',
      endTime: '11:45',
      label: 'Group Guided Reading Rotations',
      category: 'lesson',
      notes: 'Station rotations (Reading Mat, DBE Workbook, Phonics, Maths Games)',
    },
    {
      id: `${dayPrefix}-7`,
      startTime: '11:45',
      endTime: '12:05',
      label: 'Second Break',
      category: 'break',
      notes: 'Toilet break & water bottles',
    },
    {
      id: `${dayPrefix}-8`,
      startTime: '12:05',
      endTime: isFriday ? '12:45' : '13:15',
      label: isFriday ? 'First Additional Language & Story Time' : 'FAL & Life Skills',
      category: 'lesson',
      notes: isFriday
        ? 'Oral vocabulary, Friday parent notice & library books'
        : 'Oral FAL vocabulary, Beginning Knowledge & Creative Arts',
    },
    {
      id: `${dayPrefix}-9`,
      startTime: isFriday ? '12:45' : '13:15',
      endTime: isFriday ? '13:00' : '13:30',
      label: isFriday ? 'Earlier Friday Dismissal' : 'School Closing & Dismissal',
      category: 'dismissal',
      notes: 'Pack bags, line up with Line Leader, walk to gate / transport',
    },
  ];

  if (dayPrefix === 'tue' || dayPrefix === 'thu') {
    base.push({
      id: `${dayPrefix}-10`,
      startTime: '13:45',
      endTime: '14:30',
      label: dayPrefix === 'tue' ? 'Mini-Sport & Ball Skills' : 'Choir / Reading Club',
      category: 'extracurricular',
      notes: 'Selected learners • Aftercare hand-over at 14:30',
    });
  }

  return base;
}

export function createDefaultSchoolTimetable(): SchoolTimetable {
  const days: Record<WeekdayKey, TimetableSlot[]> = {
    monday: buildStandardWeekdaySlots(false, 'mon'),
    tuesday: buildStandardWeekdaySlots(false, 'tue'),
    wednesday: buildStandardWeekdaySlots(false, 'wed'),
    thursday: buildStandardWeekdaySlots(false, 'thu'),
    friday: buildStandardWeekdaySlots(true, 'fri'),
  };
  return {
    languageMode: 'bilingual',
    days,
    updatedAt: new Date().toISOString(),
  };
}

export const DEFAULT_CUSTOM_FIELDS: CustomFieldDef[] = [
  { id: 'cemisNumber', label: 'CEMIS Number', type: 'text', visible: true, order: 0 },
  {
    id: 'abilityGroup',
    label: 'Ability Group',
    type: 'dropdown',
    visible: true,
    options: ['Lions', 'Zebras', 'Springboks'],
    order: 1,
  },
  { id: 'homeLanguage', label: 'Home Language', type: 'text', visible: true, order: 2 },
  {
    id: 'transport',
    label: 'Transport',
    type: 'dropdown',
    visible: false,
    options: ['Walk', 'School Bus', 'Parent Lift', 'Scholar Transport'],
    order: 3,
  },
  { id: 'parentContact', label: 'Parent Contact', type: 'text', visible: false, order: 4 },
  { id: 'supportFlag', label: 'Support Flag', type: 'checkbox', visible: true, order: 5 },
  { id: 'birthday', label: 'Birthday', type: 'date', visible: false, order: 6 },
];

const HELPER_ROLES: HelperDutyRole[] = [
  'Line Leader',
  'Book Monitor',
  'Weather Helper',
  'Board Eraser',
];

function formatMonthDayIso(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `2018-${m}-${d}`;
}

function getIsoWeekNumber(date: Date): number {
  const copy = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(copy.getUTCFullYear(), 0, 1));
  return Math.ceil(((copy.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function extractMonthDay(raw?: string | number | boolean): { month: number; day: number } | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    return { month: Number(isoMatch[2]), day: Number(isoMatch[3]) };
  }
  const mdMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})$/);
  if (mdMatch) {
    return { month: Number(mdMatch[1]), day: Number(mdMatch[2]) };
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return { month: parsed.getMonth() + 1, day: parsed.getDate() };
  }
  return null;
}

function buildDemoBirthdays(index: number): string {
  const today = new Date();
  if (index === 0) {
    return formatMonthDayIso(today);
  }
  if (index === 4) {
    const plusTwo = new Date(today);
    plusTwo.setDate(today.getDate() + 2);
    return formatMonthDayIso(plusTwo);
  }
  const month = ((index * 3) % 12) + 1;
  const day = ((index * 7) % 27) + 1;
  return `2018-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function buildDemoReaderLevel(group: AbilityGroup, hlRating: CapsRating): string {
  if (group === 'Lions' || hlRating >= 6) return 'Level 8 (Turquoise)';
  if (group === 'Zebras' || hlRating >= 4) return 'Level 5 (Green)';
  return 'Level 2 (Red)';
}

function cloneData<T>(value: T): T {
  return structuredClone(value);
}

function readJsonStorage<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage write errors
  }
}

function emitWorkspaceChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(WORKSPACE_CHANGE_EVENT));
  }
}

function createCleanDriveFolders(): DriveFolder[] {
  return SEED_DRIVE_FOLDERS.map((folder) => ({
    ...cloneData(folder),
    syncState: 'local-only',
    lastSyncedAt: 'Not synced yet',
    files: [],
  }));
}

interface PersistedWorkspaceOverrides {
  abilityGroups: string[];
  driveFolders: DriveFolder[];
  lastSyncedAt: string;
  helperWeekOffset?: number;
  customCapsTheme?: string;
  customPhonics?: string[];
  customSightWords?: string[];
}

export class OfflineMockDataProvider implements TeacherDataProvider {
  private readonly demoMode: boolean;
  private settings: AppSettings;
  private customFields: CustomFieldDef[];
  private learners: Learner[];
  private driveFolders: DriveFolder[];
  private abilityGroups: string[];
  private rotationStations: RotationStation[];
  private schoolTimetable: SchoolTimetable;
  private guidedReadingLogs: GuidedReadingGroupLog[];
  private atpMilestones: AtpTermMilestone[];
  private sampleClassroomActive: boolean;
  private teacherProfile: TeacherProfile | null;
  private feedbackNotes: BetaFeedbackNote[];
  private lastSyncedAt: string;
  private helperWeekOffset: number;
  private customCapsTheme?: string;
  private customPhonics?: string[];
  private customSightWords?: string[];
  private completedRoutineIds: Set<string>;

  constructor(demoMode: boolean = IS_DEMO_MODE) {
    this.demoMode = demoMode;
    this.teacherProfile = readJsonStorage<TeacherProfile>(PROFILE_STORAGE_KEY);
    this.feedbackNotes = readJsonStorage<BetaFeedbackNote[]>(FEEDBACK_STORAGE_KEY) ?? [];
    this.customFields =
      readJsonStorage<CustomFieldDef[]>(CUSTOM_FIELDS_STORAGE_KEY) ??
      cloneData(DEFAULT_CUSTOM_FIELDS);
    this.completedRoutineIds = new Set<string>();

    const savedSettings = readJsonStorage<AppSettings>(SETTINGS_STORAGE_KEY);
    this.settings = {
      grade: demoMode ? SEED_CLASS_CONTEXT.grade : 2,
      term: 1,
      academicYear: 2026,
      schoolName: demoMode ? SEED_CLASS_CONTEXT.schoolName : '',
      emisNumber: demoMode ? '010412345' : '',
      className: demoMode ? SEED_CLASS_CONTEXT.className : '',
      teacherName: demoMode ? SEED_CLASS_CONTEXT.teacherName : '',
      languageOfInstruction: 'English',
      firstAdditionalLanguage: 'Afrikaans',
      schoolFontName: 'Teachers Pet',
      geminiModel: 'gemini-2.0-flash',
      popiaAnonymize: true,
      pinLockEnabled: false,
      localPin: '1234',
      idleAutoLockMinutes: 0,
      onboardingDismissed: demoMode,
      ...(savedSettings ?? {}),
    };
    if (!this.settings.firstAdditionalLanguage) {
      this.settings.firstAdditionalLanguage =
        this.settings.languageOfInstruction === 'English' ? 'Afrikaans' : 'English';
    }

    const savedOverrides = readJsonStorage<PersistedWorkspaceOverrides>(CLEAN_STATE_STORAGE_KEY);
    this.customCapsTheme = savedOverrides?.customCapsTheme;
    this.customPhonics = savedOverrides?.customPhonics;
    this.customSightWords = savedOverrides?.customSightWords;
    this.helperWeekOffset = savedOverrides?.helperWeekOffset ?? 0;

    if (demoMode) {
      const savedLearners = readJsonStorage<Learner[]>(LEARNERS_STORAGE_KEY);
      this.learners =
        savedLearners ??
        cloneData(SEED_LEARNERS_GRADE_2B).map((l, idx) => {
          const bday = buildDemoBirthdays(idx);
          return {
            ...l,
            cemisNumber: `WC2026${String(idx + 1).padStart(4, '0')}`,
            birthday: bday,
            readerLevel: buildDemoReaderLevel(l.abilityGroup, l.ratings.homeLanguage),
            observationTags:
              l.ratings.homeLanguage <= 3
                ? ['Blending', 'Needs Concrete Apparatus']
                : l.ratings.homeLanguage >= 6
                  ? ['Fluency', 'Confident Reader']
                  : ['Sight Words'],
            customFields: {
              supportFlag: l.siasStage !== 'none',
              birthday: bday,
            },
          };
        });
      this.driveFolders = savedOverrides?.driveFolders ?? cloneData(SEED_DRIVE_FOLDERS);
      this.abilityGroups = savedOverrides?.abilityGroups ?? ['Lions', 'Zebras', 'Springboks'];
      this.lastSyncedAt = savedOverrides?.lastSyncedAt ?? 'Today, 07:42';
    } else {
      // Clean Production Mode: zero dummy learners unless the teacher explicitly added/imported them
      this.learners = readJsonStorage<Learner[]>(LEARNERS_STORAGE_KEY) ?? [];
      this.driveFolders = savedOverrides?.driveFolders ?? createCleanDriveFolders();
      this.abilityGroups = savedOverrides?.abilityGroups ?? ['Lions', 'Zebras', 'Springboks'];
      this.lastSyncedAt = savedOverrides?.lastSyncedAt ?? 'Not synced yet';
    }

    const savedStations = readJsonStorage<RotationStation[]>(ROTATION_STATIONS_STORAGE_KEY);
    this.rotationStations =
      savedStations && savedStations.length > 0
        ? savedStations
        : createDefaultRotationStations();

    const savedTimetable = readJsonStorage<SchoolTimetable>(SCHOOL_TIMETABLE_STORAGE_KEY);
    this.schoolTimetable =
      savedTimetable && savedTimetable.days
        ? savedTimetable
        : createDefaultSchoolTimetable();

    const savedReadingLogs = readJsonStorage<GuidedReadingGroupLog[]>(GUIDED_READING_LOGS_STORAGE_KEY);
    this.guidedReadingLogs =
      savedReadingLogs && savedReadingLogs.length > 0
        ? savedReadingLogs
        : createDefaultGuidedReadingLogs(this.abilityGroups);

    const savedAtp = readJsonStorage<AtpTermMilestone[]>(ATP_MILESTONES_STORAGE_KEY);
    this.atpMilestones =
      savedAtp && savedAtp.length > 0 ? savedAtp : createDefaultAtpMilestones();

    this.sampleClassroomActive = Boolean(readJsonStorage<boolean>(SAMPLE_MODE_STORAGE_KEY));
  }

  private persistAll(): void {
    writeJsonStorage(SETTINGS_STORAGE_KEY, this.settings);
    writeJsonStorage(LEARNERS_STORAGE_KEY, this.learners);
    writeJsonStorage(CUSTOM_FIELDS_STORAGE_KEY, this.customFields);
    writeJsonStorage(ROTATION_STATIONS_STORAGE_KEY, this.rotationStations);
    writeJsonStorage(SCHOOL_TIMETABLE_STORAGE_KEY, this.schoolTimetable);
    writeJsonStorage(GUIDED_READING_LOGS_STORAGE_KEY, this.guidedReadingLogs);
    writeJsonStorage(ATP_MILESTONES_STORAGE_KEY, this.atpMilestones);
    writeJsonStorage(SAMPLE_MODE_STORAGE_KEY, this.sampleClassroomActive);
    writeJsonStorage<PersistedWorkspaceOverrides>(CLEAN_STATE_STORAGE_KEY, {
      abilityGroups: this.abilityGroups,
      driveFolders: this.driveFolders,
      lastSyncedAt: this.lastSyncedAt,
      helperWeekOffset: this.helperWeekOffset,
      customCapsTheme: this.customCapsTheme,
      customPhonics: this.customPhonics,
      customSightWords: this.customSightWords,
    });
  }

  isDemoMode(): boolean {
    return this.demoMode;
  }

  async getSettings(): Promise<AppSettings> {
    return cloneData(this.settings);
  }

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    this.settings = { ...this.settings, ...patch };
    if (patch.geminiModel) {
      setStoredGeminiModel(patch.geminiModel);
    }
    if (typeof patch.popiaAnonymize === 'boolean') {
      setStoredPopiaAnonymize(patch.popiaAnonymize);
    }
    this.persistAll();
    emitWorkspaceChange();
    return cloneData(this.settings);
  }

  async setActiveGrade(grade: FoundationGrade): Promise<AppSettings> {
    this.customCapsTheme = undefined;
    this.customPhonics = undefined;
    this.customSightWords = undefined;
    return this.updateSettings({ grade });
  }

  async setActiveTerm(term: 1 | 2 | 3 | 4): Promise<AppSettings> {
    this.customCapsTheme = undefined;
    this.customPhonics = undefined;
    this.customSightWords = undefined;
    return this.updateSettings({ term });
  }

  async getCustomFields(): Promise<CustomFieldDef[]> {
    return cloneData(this.customFields).sort((a, b) => a.order - b.order);
  }

  async saveCustomFields(fields: CustomFieldDef[]): Promise<CustomFieldDef[]> {
    this.customFields = cloneData(fields).map((f, idx) => ({ ...f, order: idx }));
    const groupField = this.customFields.find((f) => f.id === 'abilityGroup');
    if (groupField?.options?.length) {
      this.abilityGroups = [...groupField.options];
    }
    this.persistAll();
    emitWorkspaceChange();
    return this.getCustomFields();
  }

  async addLearner(
    input: Partial<Learner> & { firstName: string; lastName: string },
  ): Promise<Learner> {
    const nextIdx = this.learners.length + 1;
    const grade = input.grade ?? this.settings.grade;
    const cls = input.className ?? (this.settings.className || `${grade}A`);
    const created: Learner = {
      id: `lrn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      anonymizedCode: input.anonymizedCode || `L-${cls}-${String(nextIdx).padStart(2, '0')}`,
      cemisNumber: input.cemisNumber ?? '',
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      grade,
      className: cls,
      abilityGroup: (input.abilityGroup as AbilityGroup) ?? 'Zebras',
      homeLanguage: input.homeLanguage || this.settings.languageOfInstruction || 'English',
      ratings: input.ratings ?? {
        homeLanguage: 4,
        fal: 4,
        mathematics: 4,
        lifeSkills: 4,
      },
      attendance: input.attendance ?? {
        today: 'present',
        termDaysPresent: 1,
        termDaysAbsent: 0,
        termDaysLate: 0,
      },
      siasStage: input.siasStage ?? 'none',
      siasNotes: input.siasNotes ?? [],
      customFields: input.customFields ?? {},
    };
    this.learners.push(created);
    this.persistAll();
    emitWorkspaceChange();
    return cloneData(created);
  }

  async updateLearner(learnerId: string, patch: Partial<Learner>): Promise<Learner> {
    const idx = this.learners.findIndex((l) => l.id === learnerId);
    if (idx === -1) throw new Error(`Learner not found: ${learnerId}`);
    const existing = this.learners[idx];
    this.learners[idx] = {
      ...existing,
      ...patch,
      customFields: patch.customFields
        ? { ...(existing.customFields ?? {}), ...patch.customFields }
        : existing.customFields,
    };
    this.persistAll();
    emitWorkspaceChange();
    return cloneData(this.learners[idx]);
  }

  async deleteLearner(learnerId: string): Promise<void> {
    this.learners = this.learners.filter((l) => l.id !== learnerId);
    this.persistAll();
    emitWorkspaceChange();
  }

  async bulkImportLearners(
    rows: Array<Partial<Learner> & { firstName: string; lastName: string }>,
  ): Promise<Learner[]> {
    const imported: Learner[] = [];
    for (const row of rows) {
      if (!row.firstName.trim() && !row.lastName.trim()) continue;
      const created = await this.addLearner(row);
      imported.push(created);
    }
    return imported;
  }

  async getTeacherProfile(): Promise<TeacherProfile | null> {
    return this.teacherProfile ? cloneData(this.teacherProfile) : null;
  }

  async saveTeacherProfile(profile: TeacherProfile): Promise<TeacherProfile> {
    this.teacherProfile = cloneData(profile);
    writeJsonStorage(PROFILE_STORAGE_KEY, this.teacherProfile);

    await this.updateSettings({
      teacherName: profile.teacherName,
      schoolName: profile.schoolName,
      className: profile.className,
      grade: profile.grade,
      languageOfInstruction: profile.languageOfInstruction,
      localPin: profile.localPin,
      onboardingDismissed: true,
    });
    return cloneData(this.teacherProfile);
  }

  async applyOnboardingData(payload: OnboardingPayload): Promise<void> {
    const profile: TeacherProfile = {
      ...payload.profile,
      onboardingComplete: true,
      createdAt: this.teacherProfile?.createdAt ?? new Date().toISOString(),
    };
    await this.saveTeacherProfile(profile);

    if (payload.capsTheme.trim()) {
      this.customCapsTheme = payload.capsTheme.trim();
    }
    if (payload.phonicsWords.length > 0) {
      this.customPhonics = [...payload.phonicsWords];
    }
    if (payload.sightWords.length > 0) {
      this.customSightWords = [...payload.sightWords];
    }
    if (payload.abilityGroups.length > 0) {
      this.abilityGroups = [...payload.abilityGroups];
    }

    if (payload.mirrorTemplatesToDrive) {
      const nowLabel = `Today, ${new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
      this.lastSyncedAt = nowLabel;
      const planningFolder = this.driveFolders.find((f) => f.id === 'drv-01');
      if (planningFolder) {
        planningFolder.syncState = 'synced';
        planningFolder.lastSyncedAt = nowLabel;
        if (!planningFolder.files.some((f) => f.id === 'f-onboard-caps')) {
          planningFolder.files.unshift({
            id: 'f-onboard-caps',
            name: `Grade${profile.grade}_${profile.className || 'Class'}_Onboarding_CAPS.json`,
            fileType: 'json',
            sizeLabel: '18 KB',
            lastModified: nowLabel,
            syncState: 'synced',
          });
        }
      }
    }

    this.persistAll();
    emitWorkspaceChange();
  }

  async getAbilityGroups(): Promise<string[]> {
    return [...this.abilityGroups];
  }

  async saveAbilityGroups(groups: string[]): Promise<string[]> {
    const cleaned = groups.map((g) => g.trim()).filter(Boolean);
    this.abilityGroups = cleaned.length > 0 ? cleaned : ['Lions', 'Zebras', 'Springboks'];
    const groupField = this.customFields.find((f) => f.id === 'abilityGroup');
    if (groupField) {
      groupField.options = [...this.abilityGroups];
    }
    this.persistAll();
    emitWorkspaceChange();
    return [...this.abilityGroups];
  }

  async getRotationStations(): Promise<RotationStation[]> {
    return cloneData(this.rotationStations);
  }

  async saveRotationStations(stations: RotationStation[]): Promise<RotationStation[]> {
    this.rotationStations =
      stations.length > 0 ? cloneData(stations) : createDefaultRotationStations();
    this.persistAll();
    emitWorkspaceChange();
    return cloneData(this.rotationStations);
  }

  async resetRotationStations(): Promise<RotationStation[]> {
    this.rotationStations = createDefaultRotationStations();
    this.persistAll();
    emitWorkspaceChange();
    return cloneData(this.rotationStations);
  }

  async getSchoolTimetable(): Promise<SchoolTimetable> {
    return cloneData(this.schoolTimetable);
  }

  async saveSchoolTimetable(timetable: SchoolTimetable): Promise<SchoolTimetable> {
    this.schoolTimetable = {
      ...cloneData(timetable),
      updatedAt: new Date().toISOString(),
    };
    this.persistAll();
    emitWorkspaceChange();
    return cloneData(this.schoolTimetable);
  }

  async resetSchoolTimetable(): Promise<SchoolTimetable> {
    this.schoolTimetable = createDefaultSchoolTimetable();
    this.persistAll();
    emitWorkspaceChange();
    return cloneData(this.schoolTimetable);
  }

  async getGuidedReadingLogs(): Promise<GuidedReadingGroupLog[]> {
    // Ensure every active ability group has a tracker entry
    const byName = new Map(this.guidedReadingLogs.map((l) => [l.groupName, l]));
    const defaults = createDefaultGuidedReadingLogs(this.abilityGroups);
    const merged = this.abilityGroups.map((groupName, idx) => {
      return byName.get(groupName) ?? defaults[idx] ?? {
        groupName,
        currentReader: '',
        readerLevel: '',
        phonicsFocus: '',
        observationNotes: '',
        updatedAt: new Date().toISOString(),
      };
    });
    this.guidedReadingLogs = merged;
    return cloneData(merged);
  }

  async saveGuidedReadingLog(log: GuidedReadingGroupLog): Promise<GuidedReadingGroupLog[]> {
    const stamped: GuidedReadingGroupLog = {
      ...log,
      updatedAt: new Date().toISOString(),
    };
    const idx = this.guidedReadingLogs.findIndex((l) => l.groupName === stamped.groupName);
    if (idx >= 0) {
      this.guidedReadingLogs[idx] = stamped;
    } else {
      this.guidedReadingLogs.push(stamped);
    }
    this.persistAll();
    emitWorkspaceChange();
    return this.getGuidedReadingLogs();
  }

  async getAtpMilestones(): Promise<AtpTermMilestone[]> {
    return cloneData(this.atpMilestones);
  }

  async toggleAtpMilestone(id: string): Promise<AtpTermMilestone[]> {
    this.atpMilestones = this.atpMilestones.map((m) =>
      m.id === id ? { ...m, completed: !m.completed } : m,
    );
    this.persistAll();
    emitWorkspaceChange();
    return cloneData(this.atpMilestones);
  }

  isSampleClassroomActive(): boolean {
    return this.sampleClassroomActive;
  }

  async loadSampleClassroom(grade: 2 | 3): Promise<void> {
    const cls = `${grade}B`;
    this.settings = {
      ...this.settings,
      grade,
      className: cls,
      schoolName: this.settings.schoolName || 'Proteadal Primary School (Sample)',
      teacherName: this.settings.teacherName || 'Ms. N. Mokoena',
      emisNumber: this.settings.emisNumber || '010412345',
    };
    this.learners = cloneData(SEED_LEARNERS_GRADE_2B).map((l, idx) => {
      const bday = buildDemoBirthdays(idx);
      return {
        ...l,
        grade,
        className: cls,
        anonymizedCode: `L-${cls}-${String(idx + 1).padStart(2, '0')}`,
        cemisNumber: `WC2026${String(idx + 1).padStart(4, '0')}`,
        birthday: bday,
        readerLevel: buildDemoReaderLevel(l.abilityGroup, l.ratings.homeLanguage),
        observationTags:
          l.ratings.homeLanguage <= 3
            ? ['Blending', 'Needs Concrete Apparatus']
            : l.ratings.homeLanguage >= 6
              ? ['Fluency', 'Confident Reader']
              : ['Sight Words'],
        customFields: {
          supportFlag: l.siasStage !== 'none',
          birthday: bday,
        },
      };
    });
    this.abilityGroups = ['Lions', 'Zebras', 'Springboks'];
    this.guidedReadingLogs = createDefaultGuidedReadingLogs(this.abilityGroups);
    this.sampleClassroomActive = true;
    this.persistAll();
    emitWorkspaceChange();
  }

  async clearSampleClassroom(): Promise<void> {
    this.learners = [];
    this.sampleClassroomActive = false;
    this.helperWeekOffset = 0;
    this.completedRoutineIds.clear();

    if (this.settings.schoolName.includes('(Sample)')) {
      this.settings.schoolName = '';
    }
    if (this.settings.teacherName === 'Ms. N. Mokoena') {
      this.settings.teacherName = '';
    }
    if (this.settings.emisNumber === '010412345') {
      this.settings.emisNumber = '';
    }
    if (this.settings.className === '2B' || this.settings.className === '3B') {
      this.settings.className = '';
    }

    this.guidedReadingLogs = createDefaultGuidedReadingLogs(this.abilityGroups).map((g) => ({
      ...g,
      currentReader: '',
      readerLevel: '',
      phonicsFocus: '',
      observationNotes: '',
    }));
    this.persistAll();
    emitWorkspaceChange();
  }

  async getBetaFeedbackNotes(): Promise<BetaFeedbackNote[]> {
    return cloneData(this.feedbackNotes);
  }

  async saveBetaFeedbackNote(
    note: Omit<BetaFeedbackNote, 'id' | 'createdAt'>,
  ): Promise<BetaFeedbackNote> {
    const created: BetaFeedbackNote = {
      ...note,
      id: `fb-${Date.now()}`,
      createdAt: new Date().toLocaleString(),
    };
    this.feedbackNotes.unshift(created);
    writeJsonStorage(FEEDBACK_STORAGE_KEY, this.feedbackNotes);
    return cloneData(created);
  }

  async getClassContext(): Promise<ClassContext> {
    return {
      schoolName: this.settings.schoolName,
      emisNumber: this.settings.emisNumber,
      academicYear: this.settings.academicYear,
      province: 'Western Cape',
      teacherName: this.settings.teacherName,
      languageOfInstruction: this.settings.languageOfInstruction,
      firstAdditionalLanguage: this.settings.firstAdditionalLanguage,
      grade: this.settings.grade,
      className: this.settings.className || `${this.settings.grade}A`,
      term: this.settings.term,
      week: 4,
      mode: this.demoMode ? 'demo-offline' : 'clean-production',
    };
  }

  async getLearners(filter?: LearnerFilter): Promise<Learner[]> {
    let result = this.learners;

    if (filter?.abilityGroup && filter.abilityGroup !== 'All') {
      result = result.filter((learner) => learner.abilityGroup === filter.abilityGroup);
    }

    if (filter?.siasOnly) {
      result = result.filter((learner) => learner.siasStage !== 'none');
    }

    if (filter?.searchQuery && filter.searchQuery.trim().length > 0) {
      const q = filter.searchQuery.trim().toLowerCase();
      result = result.filter(
        (learner) =>
          `${learner.firstName} ${learner.lastName}`.toLowerCase().includes(q) ||
          learner.anonymizedCode.toLowerCase().includes(q) ||
          (learner.cemisNumber ?? '').toLowerCase().includes(q) ||
          learner.abilityGroup.toLowerCase().includes(q) ||
          learner.homeLanguage.toLowerCase().includes(q),
      );
    }

    return cloneData(result);
  }

  async getLearnerById(id: string): Promise<Learner | null> {
    const found = this.learners.find((learner) => learner.id === id);
    return found ? cloneData(found) : null;
  }

  async updateLearnerAttendance(
    learnerId: string,
    status: AttendanceStatus,
  ): Promise<Learner> {
    const learner = this.learners.find((item) => item.id === learnerId);
    if (!learner) {
      throw new Error(`Learner not found: ${learnerId}`);
    }

    const previous = learner.attendance.today;
    if (previous !== status) {
      if (previous === 'present')
        learner.attendance.termDaysPresent = Math.max(0, learner.attendance.termDaysPresent - 1);
      if (previous === 'absent')
        learner.attendance.termDaysAbsent = Math.max(0, learner.attendance.termDaysAbsent - 1);
      if (previous === 'late') {
        learner.attendance.termDaysPresent = Math.max(0, learner.attendance.termDaysPresent - 1);
        learner.attendance.termDaysLate = Math.max(0, learner.attendance.termDaysLate - 1);
      }

      if (status === 'present') learner.attendance.termDaysPresent += 1;
      if (status === 'absent') learner.attendance.termDaysAbsent += 1;
      if (status === 'late') {
        learner.attendance.termDaysPresent += 1;
        learner.attendance.termDaysLate += 1;
      }

      learner.attendance.today = status;
    }

    this.persistAll();
    return cloneData(learner);
  }

  async updateLearnerRating(
    learnerId: string,
    subject: SubjectKey,
    rating: CapsRating,
  ): Promise<Learner> {
    const learner = this.learners.find((item) => item.id === learnerId);
    if (!learner) {
      throw new Error(`Learner not found: ${learnerId}`);
    }

    learner.ratings[subject] = rating;
    this.persistAll();
    return cloneData(learner);
  }

  async bulkUpdateLearnerRatings(
    learnerIds: string[],
    subject: SubjectKey,
    rating: CapsRating,
  ): Promise<Learner[]> {
    const idSet = new Set(learnerIds);
    for (const learner of this.learners) {
      if (idSet.has(learner.id)) {
        learner.ratings[subject] = rating;
      }
    }
    this.persistAll();
    return cloneData(this.learners);
  }

  async updateLearnerReadingLog(
    learnerId: string,
    patch: { readerLevel?: string; observationTags?: string[] },
  ): Promise<Learner> {
    const learner = this.learners.find((item) => item.id === learnerId);
    if (!learner) {
      throw new Error(`Learner not found: ${learnerId}`);
    }
    if (patch.readerLevel !== undefined) {
      learner.readerLevel = patch.readerLevel;
    }
    if (patch.observationTags !== undefined) {
      learner.observationTags = [...patch.observationTags];
    }
    this.persistAll();
    return cloneData(learner);
  }

  async getHelperRosterAndBirthdays(): Promise<ClassroomHelperState> {
    const gradeMatched = this.learners.filter((l) => l.grade === this.settings.grade);
    const pool = gradeMatched.length > 0 ? gradeMatched : this.learners;

    const today = new Date();
    const isoWeek = getIsoWeekNumber(today);
    const effectiveRotation = Math.max(0, isoWeek + this.helperWeekOffset);

    const assignments = HELPER_ROLES.map((role, roleIdx) => {
      if (pool.length === 0) {
        return { role, learner: null };
      }
      const learnerIdx = (effectiveRotation * HELPER_ROLES.length + roleIdx) % pool.length;
      return { role, learner: cloneData(pool[learnerIdx]) };
    });

    // Build 7-day window starting from Monday of current week through Sunday (and include today..+6)
    const todayMonth = today.getMonth() + 1;
    const todayDay = today.getDate();
    const dayOfWeek = today.getDay(); // 0=Sun..6=Sat
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() + mondayOffset);
    const weekDates = new Map<string, { label: string; isToday: boolean }>();
    const dayFmt = new Intl.DateTimeFormat('en-ZA', { weekday: 'short', day: 'numeric', month: 'short' });

    for (let i = 0; i < 7; i += 1) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      const m = d.getMonth() + 1;
      const day = d.getDate();
      weekDates.set(`${m}-${day}`, {
        label: dayFmt.format(d),
        isToday: m === todayMonth && day === todayDay,
      });
    }

    const birthdaysThisWeek: BirthdayHighlight[] = [];
    for (const learner of pool) {
      const rawBday =
        learner.birthday ??
        learner.customFields?.birthday ??
        learner.customFields?.dateOfBirth ??
        learner.customFields?.dob;
      const md = extractMonthDay(rawBday);
      if (!md) continue;
      const hit = weekDates.get(`${md.month}-${md.day}`);
      if (hit) {
        birthdaysThisWeek.push({
          learner: cloneData(learner),
          dateLabel: hit.label,
          isToday: hit.isToday,
        });
      }
    }

    birthdaysThisWeek.sort((a, b) => Number(b.isToday) - Number(a.isToday));

    return {
      weekOffset: this.helperWeekOffset,
      weekLabel:
        this.helperWeekOffset === 0
          ? 'This Week'
          : `Roster +${this.helperWeekOffset} wk${this.helperWeekOffset === 1 ? '' : 's'}`,
      assignments,
      birthdaysThisWeek,
    };
  }

  async rotateHelperRoster(): Promise<ClassroomHelperState> {
    this.helperWeekOffset += 1;
    this.persistAll();
    return this.getHelperRosterAndBirthdays();
  }

  async addSiasNote(learnerId: string, note: Omit<SiasNote, 'id'>): Promise<Learner> {
    const learner = this.learners.find((item) => item.id === learnerId);
    if (!learner) {
      throw new Error(`Learner not found: ${learnerId}`);
    }

    const createdNote: SiasNote = {
      ...note,
      id: `sias-${learnerId}-${Date.now()}`,
    };

    learner.siasNotes.unshift(createdNote);
    learner.siasStage = note.stage;
    this.persistAll();
    return cloneData(learner);
  }

  async getCapsWeekPlan(
    grade?: FoundationGrade,
    term?: 1 | 2 | 3 | 4,
    week?: number,
  ): Promise<CapsWeekPlan> {
    const activeGrade = grade ?? this.settings.grade;
    const activeTerm = term ?? this.settings.term;
    const bundle = getGradeCapsBundle(
      activeGrade,
      activeTerm,
      this.settings.className || `${activeGrade}A`,
      week ?? 4,
    );
    const plan = cloneData(bundle.plan);
    if (this.customCapsTheme) {
      plan.lifeSkillsTheme = this.customCapsTheme;
    }
    if (this.customPhonics?.length) {
      plan.subjects.homeLanguage.phonicsFocus = [...this.customPhonics];
    }
    if (this.customSightWords?.length) {
      plan.subjects.homeLanguage.sightWords = [...this.customSightWords];
    }
    plan.dailyRoutine = plan.dailyRoutine.map((b) => ({
      ...b,
      completed: this.completedRoutineIds.has(b.id) ? !b.completed : b.completed,
    }));
    return plan;
  }

  async toggleRoutineBlock(blockId: string): Promise<CapsWeekPlan> {
    if (this.completedRoutineIds.has(blockId)) {
      this.completedRoutineIds.delete(blockId);
    } else {
      this.completedRoutineIds.add(blockId);
    }
    return this.getCapsWeekPlan();
  }

  async getDriveFolders(): Promise<DriveFolder[]> {
    return cloneData(this.driveFolders);
  }

  async getDriveSyncSummary(): Promise<DriveSyncSummary> {
    const totalFolders = this.driveFolders.length;
    const allFiles = this.driveFolders.flatMap((folder) => folder.files);

    return {
      rootFolderName: 'AletheiaTeacher',
      accountLabel: 'Local PC Only (Google Drive not linked)',
      overallState: 'local-only',
      lastSyncedAt: 'Local PC',
      totalFolders,
      totalFiles: allFiles.length,
      pendingCount: 0,
      isOfflineDemo: this.demoMode,
    };
  }

  async triggerDriveSync(): Promise<DriveSyncSummary> {
    // Cloud OAuth sync is not configured in this offline-first build;
    // return the honest local-only status without faking a cloud sync.
    return this.getDriveSyncSummary();
  }

  async getDashboardSummary(): Promise<DashboardSummary> {
    const totalLearners = this.learners.length;
    const presentToday = this.learners.filter((l) => l.attendance.today === 'present').length;
    const lateToday = this.learners.filter((l) => l.attendance.today === 'late').length;
    const absentToday = this.learners.filter((l) => l.attendance.today === 'absent').length;
    const onTrackCount = this.learners.filter(
      (l) => l.ratings.homeLanguage >= 4 && l.ratings.mathematics >= 4,
    ).length;
    const siasActiveCount = this.learners.filter((l) => l.siasStage !== 'none').length;

    const plan = await this.getCapsWeekPlan();
    const subjects = Object.values(plan.subjects);
    const completed = subjects.reduce((sum, s) => sum + s.completedOutcomes, 0);
    const total = subjects.reduce((sum, s) => sum + s.totalOutcomes, 0);
    const atpCompletionPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      totalLearners,
      presentToday,
      lateToday,
      absentToday,
      onTrackCount,
      siasActiveCount,
      atpCompletionPercent,
    };
  }
}

let activeProvider: TeacherDataProvider = new OfflineMockDataProvider();

export function getDataProvider(): TeacherDataProvider {
  return activeProvider;
}

export function setDataProvider(provider: TeacherDataProvider): void {
  activeProvider = provider;
}

export const dataProvider: TeacherDataProvider = {
  getClassContext: () => activeProvider.getClassContext(),
  getLearners: (filter) => activeProvider.getLearners(filter),
  getLearnerById: (id) => activeProvider.getLearnerById(id),
  updateLearnerAttendance: (learnerId, status) =>
    activeProvider.updateLearnerAttendance(learnerId, status),
  updateLearnerRating: (learnerId, subject, rating) =>
    activeProvider.updateLearnerRating(learnerId, subject, rating),
  bulkUpdateLearnerRatings: (learnerIds, subject, rating) =>
    activeProvider.bulkUpdateLearnerRatings(learnerIds, subject, rating),
  updateLearnerReadingLog: (learnerId, patch) =>
    activeProvider.updateLearnerReadingLog(learnerId, patch),
  getHelperRosterAndBirthdays: () => activeProvider.getHelperRosterAndBirthdays(),
  rotateHelperRoster: () => activeProvider.rotateHelperRoster(),
  addSiasNote: (learnerId, note) => activeProvider.addSiasNote(learnerId, note),
  getCapsWeekPlan: (grade, term, week) => activeProvider.getCapsWeekPlan(grade, term, week),
  toggleRoutineBlock: (blockId) => activeProvider.toggleRoutineBlock(blockId),
  getDriveSyncSummary: () => activeProvider.getDriveSyncSummary(),
  getDriveFolders: () => activeProvider.getDriveFolders(),
  triggerDriveSync: () => activeProvider.triggerDriveSync(),
  getDashboardSummary: () => activeProvider.getDashboardSummary(),
  isDemoMode: () => activeProvider.isDemoMode(),
  getTeacherProfile: () => activeProvider.getTeacherProfile(),
  saveTeacherProfile: (profile) => activeProvider.saveTeacherProfile(profile),
  applyOnboardingData: (payload) => activeProvider.applyOnboardingData(payload),
  getAbilityGroups: () => activeProvider.getAbilityGroups(),
  saveAbilityGroups: (groups) => activeProvider.saveAbilityGroups(groups),
  getRotationStations: () => activeProvider.getRotationStations(),
  saveRotationStations: (stations) => activeProvider.saveRotationStations(stations),
  resetRotationStations: () => activeProvider.resetRotationStations(),
  getSchoolTimetable: () => activeProvider.getSchoolTimetable(),
  saveSchoolTimetable: (timetable) => activeProvider.saveSchoolTimetable(timetable),
  resetSchoolTimetable: () => activeProvider.resetSchoolTimetable(),
  getGuidedReadingLogs: () => activeProvider.getGuidedReadingLogs(),
  saveGuidedReadingLog: (log) => activeProvider.saveGuidedReadingLog(log),
  getAtpMilestones: () => activeProvider.getAtpMilestones(),
  toggleAtpMilestone: (id) => activeProvider.toggleAtpMilestone(id),
  isSampleClassroomActive: () => activeProvider.isSampleClassroomActive(),
  loadSampleClassroom: (grade) => activeProvider.loadSampleClassroom(grade),
  clearSampleClassroom: () => activeProvider.clearSampleClassroom(),
  getBetaFeedbackNotes: () => activeProvider.getBetaFeedbackNotes(),
  saveBetaFeedbackNote: (note) => activeProvider.saveBetaFeedbackNote(note),
  getSettings: () => activeProvider.getSettings(),
  updateSettings: (patch) => activeProvider.updateSettings(patch),
  setActiveGrade: (grade) => activeProvider.setActiveGrade(grade),
  setActiveTerm: (term) => activeProvider.setActiveTerm(term),
  getCustomFields: () => activeProvider.getCustomFields(),
  saveCustomFields: (fields) => activeProvider.saveCustomFields(fields),
  addLearner: (input) => activeProvider.addLearner(input),
  updateLearner: (learnerId, patch) => activeProvider.updateLearner(learnerId, patch),
  deleteLearner: (learnerId) => activeProvider.deleteLearner(learnerId),
  bulkImportLearners: (rows) => activeProvider.bulkImportLearners(rows),
};
