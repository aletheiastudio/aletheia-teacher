export type FoundationGrade = 1 | 2 | 3;

export type AbilityGroup = 'Lions' | 'Zebras' | 'Springboks';

/**
 * South African DBE Foundation Phase 7-point achievement scale:
 * 7 = Outstanding (80–100%)
 * 6 = Meritorious (70–79%)
 * 5 = Substantial (60–69%)
 * 4 = Adequate (50–59%)
 * 3 = Moderate (40–49%)
 * 2 = Elementary (30–39%)
 * 1 = Not Achieved (0–29%)
 */
export type CapsRating = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type SubjectKey = 'homeLanguage' | 'fal' | 'mathematics' | 'lifeSkills';

export type AttendanceStatus = 'present' | 'absent' | 'late';

export type SiasStage = 'none' | 'SNA1' | 'SNA2' | 'SBST';

export interface LearnerRatings {
  homeLanguage: CapsRating;
  fal: CapsRating;
  mathematics: CapsRating;
  lifeSkills: CapsRating;
}

export interface LearnerAttendance {
  today: AttendanceStatus;
  termDaysPresent: number;
  termDaysAbsent: number;
  termDaysLate: number;
}

export interface SiasNote {
  id: string;
  date: string;
  stage: Exclude<SiasStage, 'none'>;
  category: 'Literacy' | 'Numeracy' | 'Speech & Language' | 'Vision / Hearing' | 'Socio-Emotional' | 'Motor Skills';
  summary: string;
  intervention: string;
  followUpDate?: string;
}

export type CustomFieldType = 'text' | 'number' | 'dropdown' | 'date' | 'checkbox';

export interface CustomFieldDef {
  id: string;
  label: string;
  type: CustomFieldType;
  visible: boolean;
  options?: string[];
  order: number;
}

export interface Learner {
  id: string;
  anonymizedCode: string;
  cemisNumber?: string;
  firstName: string;
  lastName: string;
  grade: FoundationGrade;
  className: string;
  abilityGroup: AbilityGroup;
  homeLanguage: string;
  birthday?: string;
  readerLevel?: string;
  observationTags?: string[];
  ratings: LearnerRatings;
  attendance: LearnerAttendance;
  siasStage: SiasStage;
  siasNotes: SiasNote[];
  customFields?: Record<string, string | number | boolean>;
}

export type HelperDutyRole =
  | 'Line Leader'
  | 'Book Monitor'
  | 'Weather Helper'
  | 'Board Eraser';

export interface HelperDutyAssignment {
  role: HelperDutyRole;
  learner: Learner | null;
}

export interface BirthdayHighlight {
  learner: Learner;
  dateLabel: string;
  isToday: boolean;
}

export interface ClassroomHelperState {
  weekOffset: number;
  weekLabel: string;
  assignments: HelperDutyAssignment[];
  birthdaysThisWeek: BirthdayHighlight[];
}

export type RotationStationAccent = 'primary' | 'success' | 'secondary' | 'warm';

export interface RotationStation {
  id: string;
  title: string;
  badge: string;
  detail: string;
  accent: RotationStationAccent;
}

export type WeekdayKey = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';

export type TimetableSlotCategory =
  | 'arrival'
  | 'lesson'
  | 'break'
  | 'dismissal'
  | 'extracurricular';

export interface TimetableSlot {
  id: string;
  startTime: string;
  endTime: string;
  label: string;
  category: TimetableSlotCategory;
  notes: string;
}

export type TimetableLanguageMode = 'hl' | 'fal' | 'bilingual';

export interface SchoolTimetable {
  languageMode: TimetableLanguageMode;
  days: Record<WeekdayKey, TimetableSlot[]>;
  updatedAt: string;
}

export interface GuidedReadingGroupLog {
  groupName: string;
  currentReader: string;
  readerLevel: string;
  phonicsFocus: string;
  observationNotes: string;
  updatedAt: string;
}

export interface AtpTermMilestone {
  id: string;
  term: 1 | 2 | 3 | 4;
  subject: SubjectKey;
  title: string;
  completed: boolean;
}

export interface SiasDraft {
  learnerId: string;
  stage: Exclude<SiasStage, 'none'>;
  category: SiasNote['category'];
  summary: string;
  intervention: string;
  sourceSubject?: SubjectKey;
  sourceRating?: CapsRating;
}

export interface DbeWorkbookRef {
  bookTitle: string;
  term: number;
  pages: string;
  topic: string;
}

export interface CapsSubjectFocus {
  subject: SubjectKey;
  label: string;
  hoursPerWeek: number;
  focusAreas: string[];
  keyConcepts: string[];
  sightWords?: string[];
  phonicsFocus?: string[];
  dbeWorkbookRefs: DbeWorkbookRef[];
  completedOutcomes: number;
  totalOutcomes: number;
}

export interface MorningRingBlock {
  id: string;
  timeRange: string;
  title: string;
  subject: SubjectKey | 'routine';
  summary: string;
  completed: boolean;
}

export interface CapsWeekPlan {
  id: string;
  grade: FoundationGrade;
  className: string;
  term: 1 | 2 | 3 | 4;
  week: number;
  dateRange: string;
  lifeSkillsTheme: string;
  lifeSkillsSubtopics: string[];
  subjects: Record<SubjectKey, CapsSubjectFocus>;
  dailyRoutine: MorningRingBlock[];
}

export type SyncState = 'synced' | 'pending' | 'local-only' | 'error';

export interface DriveFileItem {
  id: string;
  name: string;
  fileType: 'pdf' | 'docx' | 'xlsx' | 'gdoc' | 'json' | 'png';
  sizeLabel: string;
  lastModified: string;
  syncState: SyncState;
}

export interface DriveFolder {
  id: string;
  name: string;
  description: string;
  syncState: SyncState;
  lastSyncedAt: string;
  files: DriveFileItem[];
}

export interface DriveSyncSummary {
  rootFolderName: string;
  accountLabel: string;
  overallState: SyncState;
  lastSyncedAt: string;
  totalFolders: number;
  totalFiles: number;
  pendingCount: number;
  isOfflineDemo: boolean;
}

export interface ClassContext {
  schoolName: string;
  emisNumber?: string;
  academicYear?: number;
  province: string;
  teacherName: string;
  languageOfInstruction?: string;
  firstAdditionalLanguage?: string;
  grade: FoundationGrade;
  className: string;
  term: 1 | 2 | 3 | 4;
  week: number;
  mode: 'demo-offline' | 'clean-production' | 'sqlite-drive';
}

export type GeminiModelId = 'gemini-2.0-flash' | 'gemini-2.5-flash' | 'gemini-2.5-pro';

export interface AppSettings {
  grade: FoundationGrade;
  term: 1 | 2 | 3 | 4;
  academicYear: number;
  schoolName: string;
  emisNumber: string;
  className: string;
  teacherName: string;
  languageOfInstruction: string;
  firstAdditionalLanguage: string;
  schoolFontName?: string;
  schoolFontDataUrl?: string;
  geminiModel: GeminiModelId;
  aiProvider?: 'gemini' | 'groq' | 'openrouter' | 'local';
  aiBaseUrl?: string;
  aiModel?: string;
  popiaAnonymize: boolean;
  pinLockEnabled: boolean;
  localPin: string;
  idleAutoLockMinutes: number;
  onboardingDismissed: boolean;
}

export interface ClassroomHardwareCheck {
  hasProjector: boolean;
  hasPrinter: boolean;
  hasOfflineLaptop: boolean;
  hasTablet: boolean;
}

export interface TeacherProfile {
  teacherName: string;
  schoolName: string;
  className: string;
  grade: FoundationGrade;
  languageOfInstruction: string;
  localPin: string;
  popiaConfirmed: boolean;
  driveConnected: boolean;
  hardware: ClassroomHardwareCheck;
  onboardingComplete: boolean;
  createdAt: string;
}

export interface OnboardingPayload {
  profile: Omit<TeacherProfile, 'createdAt' | 'onboardingComplete'>;
  capsTheme: string;
  phonicsWords: string[];
  sightWords: string[];
  assessmentColumns: string[];
  abilityGroups: string[];
  schoolFonts: string[];
  mirrorTemplatesToDrive: boolean;
}

export interface BetaFeedbackNote {
  id: string;
  createdAt: string;
  grade: FoundationGrade;
  area: string;
  message: string;
}

export interface LearnerFilter {
  abilityGroup?: AbilityGroup | 'All';
  siasOnly?: boolean;
  searchQuery?: string;
}

export interface DashboardSummary {
  totalLearners: number;
  presentToday: number;
  lateToday: number;
  absentToday: number;
  onTrackCount: number;
  siasActiveCount: number;
  atpCompletionPercent: number;
}

export interface TeacherDataProvider {
  getClassContext(): Promise<ClassContext>;
  getLearners(filter?: LearnerFilter): Promise<Learner[]>;
  getLearnerById(id: string): Promise<Learner | null>;
  updateLearnerAttendance(learnerId: string, status: AttendanceStatus): Promise<Learner>;
  updateLearnerRating(
    learnerId: string,
    subject: SubjectKey,
    rating: CapsRating,
  ): Promise<Learner>;
  bulkUpdateLearnerRatings(
    learnerIds: string[],
    subject: SubjectKey,
    rating: CapsRating,
  ): Promise<Learner[]>;
  updateLearnerReadingLog(
    learnerId: string,
    patch: { readerLevel?: string; observationTags?: string[] },
  ): Promise<Learner>;
  getHelperRosterAndBirthdays(): Promise<ClassroomHelperState>;
  rotateHelperRoster(): Promise<ClassroomHelperState>;
  addSiasNote(learnerId: string, note: Omit<SiasNote, 'id'>): Promise<Learner>;
  getCapsWeekPlan(grade?: FoundationGrade, term?: 1 | 2 | 3 | 4, week?: number): Promise<CapsWeekPlan>;
  toggleRoutineBlock(blockId: string): Promise<CapsWeekPlan>;
  getDriveSyncSummary(): Promise<DriveSyncSummary>;
  getDriveFolders(): Promise<DriveFolder[]>;
  triggerDriveSync(): Promise<DriveSyncSummary>;
  getDashboardSummary(): Promise<DashboardSummary>;
  isDemoMode(): boolean;
  getTeacherProfile(): Promise<TeacherProfile | null>;
  saveTeacherProfile(profile: TeacherProfile): Promise<TeacherProfile>;
  applyOnboardingData(payload: OnboardingPayload): Promise<void>;
  getAbilityGroups(): Promise<string[]>;
  saveAbilityGroups(groups: string[]): Promise<string[]>;
  getRotationStations(): Promise<RotationStation[]>;
  saveRotationStations(stations: RotationStation[]): Promise<RotationStation[]>;
  resetRotationStations(): Promise<RotationStation[]>;
  getSchoolTimetable(): Promise<SchoolTimetable>;
  saveSchoolTimetable(timetable: SchoolTimetable): Promise<SchoolTimetable>;
  resetSchoolTimetable(): Promise<SchoolTimetable>;
  getGuidedReadingLogs(): Promise<GuidedReadingGroupLog[]>;
  saveGuidedReadingLog(log: GuidedReadingGroupLog): Promise<GuidedReadingGroupLog[]>;
  getAtpMilestones(): Promise<AtpTermMilestone[]>;
  toggleAtpMilestone(id: string): Promise<AtpTermMilestone[]>;
  isSampleClassroomActive(): boolean;
  loadSampleClassroom(grade: 2 | 3): Promise<void>;
  clearSampleClassroom(): Promise<void>;
  getBetaFeedbackNotes(): Promise<BetaFeedbackNote[]>;
  saveBetaFeedbackNote(note: Omit<BetaFeedbackNote, 'id' | 'createdAt'>): Promise<BetaFeedbackNote>;
  getSettings(): Promise<AppSettings>;
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;
  setActiveGrade(grade: FoundationGrade): Promise<AppSettings>;
  setActiveTerm(term: 1 | 2 | 3 | 4): Promise<AppSettings>;
  getCustomFields(): Promise<CustomFieldDef[]>;
  saveCustomFields(fields: CustomFieldDef[]): Promise<CustomFieldDef[]>;
  addLearner(input: Partial<Learner> & { firstName: string; lastName: string }): Promise<Learner>;
  updateLearner(learnerId: string, patch: Partial<Learner>): Promise<Learner>;
  deleteLearner(learnerId: string): Promise<void>;
  bulkImportLearners(
    rows: Array<Partial<Learner> & { firstName: string; lastName: string }>,
  ): Promise<Learner[]>;
}
