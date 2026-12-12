import {
  SEED_CAPS_WEEK_4,
  SEED_CLASS_CONTEXT,
  SEED_DRIVE_FOLDERS,
  SEED_LEARNERS_GRADE_2B,
} from '../mock-data/seedGrade2';
import type {
  AttendanceStatus,
  BetaFeedbackNote,
  CapsRating,
  CapsWeekPlan,
  ClassContext,
  DashboardSummary,
  DriveFolder,
  DriveSyncSummary,
  FoundationGrade,
  Learner,
  LearnerFilter,
  OnboardingPayload,
  SiasNote,
  SubjectKey,
  TeacherDataProvider,
  TeacherProfile,
} from '../types/teacher';

export const APP_VERSION_LABEL = 'Beta 0.1';
export const IS_DEMO_MODE =
  (import.meta.env.VITE_DEMO_MODE as string | undefined)?.toLowerCase() !== 'false';

const PROFILE_STORAGE_KEY = 'aletheia-teacher-profile-v1';
const CLEAN_STATE_STORAGE_KEY = 'aletheia-clean-workspace-v1';
const FEEDBACK_STORAGE_KEY = 'aletheia-beta-feedback-v1';

function cloneData<T>(value: T): T {
  return structuredClone(value);
}

function createCleanClassContext(): ClassContext {
  return {
    schoolName: '',
    province: 'South Africa',
    teacherName: '',
    languageOfInstruction: 'English',
    grade: 2,
    className: '',
    term: 1,
    week: 1,
    mode: 'clean-production',
  };
}

function createCleanCapsPlan(grade: FoundationGrade = 2, className = ''): CapsWeekPlan {
  return {
    id: `caps-g${grade}-t1-w1`,
    grade,
    className,
    term: 1,
    week: 1,
    dateRange: 'Current School Week',
    lifeSkillsTheme: 'Upload your weekly ATP or use Onboarding Wizard to set theme',
    lifeSkillsSubtopics: [],
    subjects: {
      homeLanguage: {
        subject: 'homeLanguage',
        label: 'Home Language',
        hoursPerWeek: 8,
        focusAreas: [],
        keyConcepts: [],
        phonicsFocus: [],
        sightWords: [],
        dbeWorkbookRefs: [],
        completedOutcomes: 0,
        totalOutcomes: 4,
      },
      fal: {
        subject: 'fal',
        label: 'First Additional Language',
        hoursPerWeek: 3,
        focusAreas: [],
        keyConcepts: [],
        dbeWorkbookRefs: [],
        completedOutcomes: 0,
        totalOutcomes: 4,
      },
      mathematics: {
        subject: 'mathematics',
        label: 'Mathematics',
        hoursPerWeek: 7,
        focusAreas: [],
        keyConcepts: [],
        dbeWorkbookRefs: [],
        completedOutcomes: 0,
        totalOutcomes: 4,
      },
      lifeSkills: {
        subject: 'lifeSkills',
        label: 'Life Skills',
        hoursPerWeek: 6,
        focusAreas: [],
        keyConcepts: [],
        dbeWorkbookRefs: [],
        completedOutcomes: 0,
        totalOutcomes: 4,
      },
    },
    dailyRoutine: [
      {
        id: 'rt-clean-1',
        timeRange: '07:45 – 08:15',
        title: 'Morning Ring & Register',
        subject: 'lifeSkills',
        summary: 'Daily attendance, weather chart, and calendar talk.',
        completed: false,
      },
    ],
  };
}

function createCleanDriveFolders(): DriveFolder[] {
  return SEED_DRIVE_FOLDERS.map((folder) => ({
    ...cloneData(folder),
    syncState: 'local-only',
    lastSyncedAt: 'Not synced yet',
    files: [],
  }));
}

interface PersistedCleanState {
  classContext: ClassContext;
  capsPlan: CapsWeekPlan;
  abilityGroups: string[];
  driveFolders: DriveFolder[];
  lastSyncedAt: string;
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

/**
 * Offline-first data provider supporting both Demo Mode (VITE_DEMO_MODE !== 'false')
 * and Clean Production Mode (VITE_DEMO_MODE=false, zero dummy learners/marks/school data).
 */
export class OfflineMockDataProvider implements TeacherDataProvider {
  private readonly demoMode: boolean;
  private classContext: ClassContext;
  private learners: Learner[];
  private capsPlan: CapsWeekPlan;
  private driveFolders: DriveFolder[];
  private abilityGroups: string[];
  private teacherProfile: TeacherProfile | null;
  private feedbackNotes: BetaFeedbackNote[];
  private lastSyncedAt: string;

  constructor(demoMode: boolean = IS_DEMO_MODE) {
    this.demoMode = demoMode;
    this.teacherProfile = readJsonStorage<TeacherProfile>(PROFILE_STORAGE_KEY);
    this.feedbackNotes = readJsonStorage<BetaFeedbackNote[]>(FEEDBACK_STORAGE_KEY) ?? [];

    if (demoMode) {
      this.classContext = cloneData(SEED_CLASS_CONTEXT);
      this.learners = cloneData(SEED_LEARNERS_GRADE_2B);
      this.capsPlan = cloneData(SEED_CAPS_WEEK_4);
      this.driveFolders = cloneData(SEED_DRIVE_FOLDERS);
      this.abilityGroups = ['Lions', 'Zebras', 'Springboks'];
      this.lastSyncedAt = 'Today, 07:42';
    } else {
      const saved = readJsonStorage<PersistedCleanState>(CLEAN_STATE_STORAGE_KEY);
      this.learners = []; // Zero dummy learners in Clean Production Mode
      this.classContext = saved?.classContext ?? createCleanClassContext();
      this.capsPlan = saved?.capsPlan ?? createCleanCapsPlan();
      this.abilityGroups = saved?.abilityGroups ?? ['Lions', 'Zebras', 'Springboks'];
      this.driveFolders = saved?.driveFolders ?? createCleanDriveFolders();
      this.lastSyncedAt = saved?.lastSyncedAt ?? 'Not synced yet';

      if (this.teacherProfile) {
        this.classContext = {
          ...this.classContext,
          teacherName: this.teacherProfile.teacherName,
          schoolName: this.teacherProfile.schoolName,
          className: this.teacherProfile.className,
          grade: this.teacherProfile.grade,
          languageOfInstruction: this.teacherProfile.languageOfInstruction,
        };
      }
    }
  }

  private persistCleanState(): void {
    if (this.demoMode) return;
    writeJsonStorage<PersistedCleanState>(CLEAN_STATE_STORAGE_KEY, {
      classContext: this.classContext,
      capsPlan: this.capsPlan,
      abilityGroups: this.abilityGroups,
      driveFolders: this.driveFolders,
      lastSyncedAt: this.lastSyncedAt,
    });
  }

  isDemoMode(): boolean {
    return this.demoMode;
  }

  async getTeacherProfile(): Promise<TeacherProfile | null> {
    return this.teacherProfile ? cloneData(this.teacherProfile) : null;
  }

  async saveTeacherProfile(profile: TeacherProfile): Promise<TeacherProfile> {
    this.teacherProfile = cloneData(profile);
    writeJsonStorage(PROFILE_STORAGE_KEY, this.teacherProfile);

    this.classContext = {
      ...this.classContext,
      teacherName: profile.teacherName,
      schoolName: profile.schoolName,
      className: profile.className,
      grade: profile.grade,
      languageOfInstruction: profile.languageOfInstruction,
    };
    this.capsPlan.grade = profile.grade;
    this.capsPlan.className = profile.className;
    this.persistCleanState();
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
      this.capsPlan.lifeSkillsTheme = payload.capsTheme.trim();
    }
    if (payload.phonicsWords.length > 0) {
      this.capsPlan.subjects.homeLanguage.phonicsFocus = [...payload.phonicsWords];
    }
    if (payload.sightWords.length > 0) {
      this.capsPlan.subjects.homeLanguage.sightWords = [...payload.sightWords];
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

    this.persistCleanState();
  }

  async getAbilityGroups(): Promise<string[]> {
    return [...this.abilityGroups];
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
    return cloneData(this.classContext);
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
    return cloneData(learner);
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

    return cloneData(learner);
  }

  async getCapsWeekPlan(
    _grade?: FoundationGrade,
    _term?: 1 | 2 | 3 | 4,
    _week?: number,
  ): Promise<CapsWeekPlan> {
    return cloneData(this.capsPlan);
  }

  async toggleRoutineBlock(blockId: string): Promise<CapsWeekPlan> {
    const block = this.capsPlan.dailyRoutine.find((item) => item.id === blockId);
    if (block) {
      block.completed = !block.completed;
    }
    this.persistCleanState();
    return cloneData(this.capsPlan);
  }

  async getDriveFolders(): Promise<DriveFolder[]> {
    return cloneData(this.driveFolders);
  }

  async getDriveSyncSummary(): Promise<DriveSyncSummary> {
    const totalFolders = this.driveFolders.length;
    const allFiles = this.driveFolders.flatMap((folder) => folder.files);
    const pendingCount = allFiles.filter((file) => file.syncState === 'pending').length;

    return {
      rootFolderName: 'AletheiaTeacher',
      accountLabel: this.demoMode
        ? 'demo.teacher@proteadalprimary.co.za (Offline Demo)'
        : this.teacherProfile?.driveConnected
          ? `${this.teacherProfile.teacherName} • Google Drive Linked`
          : 'Local Only (Connect Google Drive in Setup)',
      overallState: pendingCount > 0 ? 'pending' : this.demoMode || this.teacherProfile?.driveConnected ? 'synced' : 'local-only',
      lastSyncedAt: this.lastSyncedAt,
      totalFolders,
      totalFiles: allFiles.length,
      pendingCount,
      isOfflineDemo: this.demoMode,
    };
  }

  async triggerDriveSync(): Promise<DriveSyncSummary> {
    const nowLabel = `Today, ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    this.lastSyncedAt = nowLabel;

    this.driveFolders = this.driveFolders.map((folder) => ({
      ...folder,
      syncState: 'synced',
      lastSyncedAt: nowLabel,
      files: folder.files.map((file) => ({
        ...file,
        syncState: 'synced',
      })),
    }));

    this.persistCleanState();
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

    const subjects = Object.values(this.capsPlan.subjects);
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
  getBetaFeedbackNotes: () => activeProvider.getBetaFeedbackNotes(),
  saveBetaFeedbackNote: (note) => activeProvider.saveBetaFeedbackNote(note),
};
