import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Cake,
  Calculator,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudRain,
  CloudSun,
  Copy,
  MessageSquareText,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Timer,
  Trash2,
  Users,
  Wand2,
  Wind,
} from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext';
import { dataProvider, WORKSPACE_CHANGE_EVENT } from '../services/dataProvider';
import {
  reformatParentNoticeWithAi,
  type ParentNoticeLanguage,
  type ParentNoticeStyle,
} from '../services/geminiAssistant';
import { exportReliefTeacherPack } from '../services/officeGenerator';
import type {
  AbilityGroup,
  AppSettings,
  AttendanceStatus,
  CapsWeekPlan,
  ClassroomHelperState,
  FoundationGrade,
  GuidedReadingGroupLog,
  HelperDutyRole,
  Learner,
  RotationStation,
  RotationStationAccent,
  SchoolTimetable,
  SiasDraft,
  WeekdayKey,
} from '../types/teacher';
import '../styles/pages.css';

type WeatherId = 'sunny' | 'partly-cloudy' | 'rainy' | 'windy' | 'cool';

const WEATHER_OPTIONS: { id: WeatherId; label: string; icon: ReactNode }[] = [
  { id: 'sunny', label: 'Sunny', icon: <Sun size={18} /> },
  { id: 'partly-cloudy', label: 'Partly Cloudy', icon: <CloudSun size={18} /> },
  { id: 'rainy', label: 'Rainy', icon: <CloudRain size={18} /> },
  { id: 'windy', label: 'Windy', icon: <Wind size={18} /> },
  { id: 'cool', label: 'Cool', icon: <Cloud size={18} /> },
];

const TIMER_PRESETS_MINUTES = [5, 10, 15] as const;
const STATION_TIMER_PRESETS = [15, 20] as const;

const NEXT_ATTENDANCE: Record<AttendanceStatus, AttendanceStatus> = {
  present: 'late',
  late: 'absent',
  absent: 'present',
};

const QUICK_PARENT_REMINDERS = [
  'Please return school library books on Monday.',
  'Wear PT / sports uniform on Friday.',
  'Please sign the weekly reading & homework book.',
  'Pack a healthy snack and labelled water bottle.',
] as const;

const ROLE_BADGE_SHORT: Record<HelperDutyRole, string> = {
  'Line Leader': 'LL',
  'Book Monitor': 'BM',
  'Weather Helper': 'WH',
  'Board Eraser': 'BE',
};

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface DashboardMorningRingProps {
  onCreateSiasDraft?: (draft: SiasDraft) => void;
}

export function DashboardMorningRing({ onCreateSiasDraft }: DashboardMorningRingProps = {}) {
  const { lang, t } = useI18n();
  const [learners, setLearners] = useState<Learner[]>([]);
  const [capsPlan, setCapsPlan] = useState<CapsWeekPlan | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [abilityGroups, setAbilityGroups] = useState<string[]>(['Lions', 'Zebras', 'Springboks']);
  const [customStations, setCustomStations] = useState<RotationStation[]>([]);
  const [schoolTimetable, setSchoolTimetable] = useState<SchoolTimetable | null>(null);
  const [readingLogs, setReadingLogs] = useState<GuidedReadingGroupLog[]>([]);
  const [showReadingTracker, setShowReadingTracker] = useState<boolean>(false);
  const [siasLearnerByGroup, setSiasLearnerByGroup] = useState<Record<string, string>>({});
  const [sampleActive, setSampleActive] = useState<boolean>(() =>
    dataProvider.isSampleClassroomActive(),
  );
  const [helperState, setHelperState] = useState<ClassroomHelperState | null>(null);
  const [loading, setLoading] = useState(true);

  const [editingStations, setEditingStations] = useState(false);
  const [groupLabelsInput, setGroupLabelsInput] = useState('Lions, Zebras, Springboks');

  const [weather, setWeather] = useState<WeatherId>('sunny');
  const [schoolDay, setSchoolDay] = useState<number>(19);

  // Morning Ring general timer
  const [presetMinutes, setPresetMinutes] = useState<number>(15);
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Guided Reading & Station Rotation Board state
  const [showRotationBoard, setShowRotationBoard] = useState<boolean>(true);
  const [rotationStep, setRotationStep] = useState<number>(0);
  const [stationMinutes, setStationMinutes] = useState<15 | 20>(15);
  const [stationSecondsLeft, setStationSecondsLeft] = useState<number>(15 * 60);
  const [stationTimerRunning, setStationTimerRunning] = useState<boolean>(false);

  // Friday Parent Notice (WhatsApp / d6) collapsible + Custom Message & AI Reformat state
  const [parentNoticeOpen, setParentNoticeOpen] = useState<boolean>(false);
  const [noticeMode, setNoticeMode] = useState<'auto' | 'custom'>('auto');
  const [customMessageDraft, setCustomMessageDraft] = useState<string>('');
  const [reformatStyle, setReformatStyle] = useState<ParentNoticeStyle>('clean-structured');
  const [noticeLanguage, setNoticeLanguage] = useState<ParentNoticeLanguage>('en');
  const [reformattedNotice, setReformattedNotice] = useState<string | null>(null);
  const [reformatStatus, setReformatStatus] = useState<string | null>(null);
  const [reformatting, setReformatting] = useState<boolean>(false);
  const [selectedReminders, setSelectedReminders] = useState<string[]>([
    QUICK_PARENT_REMINDERS[2],
  ]);
  const [customReminder, setCustomReminder] = useState<string>('');
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  const [groupFilter, setGroupFilter] = useState<AbilityGroup | 'All'>('All');
  const [reliefBusy, setReliefBusy] = useState(false);

  const handleReliefPack = async () => {
    if (!capsPlan || !settings) return;
    setReliefBusy(true);
    try {
      await exportReliefTeacherPack({
        learners,
        capsPlan,
        settings,
        helperState,
        abilityGroups,
        rotationStations: customStations,
        schoolTimetable: schoolTimetable ?? undefined,
      });
    } finally {
      setReliefBusy(false);
    }
  };

  const loadMorningRing = async () => {
    const [
      loadedLearners,
      loadedPlan,
      loadedSettings,
      loadedGroups,
      loadedHelpers,
      loadedStations,
      loadedTimetable,
      loadedReadingLogs,
    ] = await Promise.all([
      dataProvider.getLearners(),
      dataProvider.getCapsWeekPlan(),
      dataProvider.getSettings(),
      dataProvider.getAbilityGroups(),
      dataProvider.getHelperRosterAndBirthdays(),
      dataProvider.getRotationStations(),
      dataProvider.getSchoolTimetable(),
      dataProvider.getGuidedReadingLogs(),
    ]);
    const activeGroups = loadedGroups.length > 0 ? loadedGroups : ['Lions', 'Zebras', 'Springboks'];
    setLearners(loadedLearners);
    setCapsPlan(loadedPlan);
    setSettings(loadedSettings);
    setAbilityGroups(activeGroups);
    setGroupLabelsInput(activeGroups.join(', '));
    setHelperState(loadedHelpers);
    setCustomStations(loadedStations);
    setSchoolTimetable(loadedTimetable);
    setReadingLogs(loadedReadingLogs);
    setSampleActive(dataProvider.isSampleClassroomActive());
    setLoading(false);
  };

  useEffect(() => {
    void loadMorningRing();
    const handler = () => void loadMorningRing();
    window.addEventListener(WORKSPACE_CHANGE_EVENT, handler);
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, handler);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    if (!stationTimerRunning) return;
    const interval = window.setInterval(() => {
      setStationSecondsLeft((prev) => {
        if (prev <= 1) {
          setStationTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [stationTimerRunning]);

  const formattedDate = useMemo(
    () =>
      new Intl.DateTimeFormat('en-ZA', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date()),
    [],
  );

  const attendanceCounts = useMemo(() => {
    const present = learners.filter((l) => l.attendance.today === 'present').length;
    const late = learners.filter((l) => l.attendance.today === 'late').length;
    const absent = learners.filter((l) => l.attendance.today === 'absent').length;
    return { present, late, absent };
  }, [learners]);

  const visibleLearners = useMemo(() => {
    if (groupFilter === 'All') return learners;
    return learners.filter((l) => l.abilityGroup === groupFilter);
  }, [learners, groupFilter]);

  const allWorkbookRefs = useMemo(() => {
    if (!capsPlan) return [];
    return Object.values(capsPlan.subjects).flatMap((subject) =>
      subject.dbeWorkbookRefs.map((ref) => ({
        subjectLabel: subject.label.split(' (')[0],
        ...ref,
      })),
    );
  }, [capsPlan]);

  // Customizable Guided Reading & Foundation Phase Rotation Board (supports any number of stations)
  const rotationStations = useMemo(() => {
    const groups = abilityGroups.length > 0 ? abilityGroups : ['Lions', 'Zebras', 'Springboks'];
    const baseStations = customStations.length > 0 ? customStations : [];
    const totalSlots = Math.max(baseStations.length, groups.length, 1);
    const slots = [...groups];
    while (slots.length < totalSlots) {
      slots.push('Extension / Free Choice');
    }

    return baseStations.map((station, idx) => {
      const assignedGroup = slots[(idx + rotationStep) % slots.length];
      const memberCount = learners.filter((l) => l.abilityGroup === assignedGroup).length;
      return {
        ...station,
        assignedGroup,
        memberCount,
        isExtensionSlot: assignedGroup === 'Extension / Free Choice',
      };
    });
  }, [abilityGroups, customStations, learners, rotationStep]);

  const todayWeekdayKey: WeekdayKey = useMemo(() => {
    const day = new Date().getDay();
    const map: Record<number, WeekdayKey> = {
      1: 'monday',
      2: 'tuesday',
      3: 'wednesday',
      4: 'thursday',
      5: 'friday',
    };
    return map[day] ?? 'monday';
  }, []);

  const todayTimetableSlots = useMemo(
    () => schoolTimetable?.days[todayWeekdayKey] ?? [],
    [schoolTimetable, todayWeekdayKey],
  );

  // POPIA-safe Friday Parent Notice draft (never includes learner names)
  const parentNoticeDraft = useMemo(() => {
    if (!capsPlan) return '';
    const schoolPrefix = settings?.schoolName?.trim() ? `${settings.schoolName.trim()} — ` : '';
    const classLabel = settings?.className?.trim() || `Grade ${capsPlan.grade}`;
    const teacherSig = settings?.teacherName?.trim() || `Grade ${capsPlan.grade} Teacher`;
    const phonics = (capsPlan.subjects.homeLanguage.phonicsFocus ?? []).slice(0, 5).join(', ');
    const sight = (capsPlan.subjects.homeLanguage.sightWords ?? []).slice(0, 5).join(', ');
    const maths = capsPlan.subjects.mathematics.focusAreas[0] ?? 'Number bonds & mental maths';
    const dbePages = allWorkbookRefs
      .slice(0, 2)
      .map((r) => `${r.subjectLabel} ${r.pages}`)
      .join(' • ');

    const reminderLines = [
      ...selectedReminders,
      ...(customReminder.trim() ? [customReminder.trim()] : []),
    ];

    const lines = [
      `Dear ${schoolPrefix}${classLabel} Parents & Guardians,`,
      '',
      `Here is our Term ${capsPlan.term} Week ${capsPlan.week} classroom update (Theme: ${capsPlan.lifeSkillsTheme}):`,
      `• Phonics focus: ${phonics || 'Weekly sound blends'}`,
      `• Sight words to practise: ${sight || 'Weekly high-frequency words'}`,
      `• Maths focus: ${maths}`,
      ...(dbePages ? [`• DBE Rainbow Workbooks: ${dbePages}`] : []),
    ];

    if (reminderLines.length > 0) {
      lines.push('', 'Reminders:');
      for (const rem of reminderLines) {
        lines.push(`- ${rem}`);
      }
    }

    lines.push(
      '',
      'Thank you for reading together for 10 minutes each evening. Have a wonderful weekend!',
      `Warm regards, ${teacherSig}`,
    );

    return lines.join('\n');
  }, [allWorkbookRefs, capsPlan, customReminder, selectedReminders, settings]);

  const handleToggleAttendance = async (learner: Learner) => {
    const nextStatus = NEXT_ATTENDANCE[learner.attendance.today];
    const updated = await dataProvider.updateLearnerAttendance(learner.id, nextStatus);
    setLearners((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const handleSelectPreset = (minutes: number) => {
    setTimerRunning(false);
    setPresetMinutes(minutes);
    setSecondsLeft(minutes * 60);
  };

  const handleResetTimer = () => {
    setTimerRunning(false);
    setSecondsLeft(presetMinutes * 60);
  };

  const handleSelectStationMinutes = (minutes: 15 | 20) => {
    setStationTimerRunning(false);
    setStationMinutes(minutes);
    setStationSecondsLeft(minutes * 60);
  };

  const handleRotateGroups = () => {
    const count = Math.max(1, rotationStations.length);
    setRotationStep((prev) => (prev + 1) % count);
    setStationTimerRunning(false);
    setStationSecondsLeft(stationMinutes * 60);
  };

  const handleUpdateStationField = (
    id: string,
    patch: Partial<RotationStation>,
  ) => {
    setCustomStations((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleAddStation = () => {
    const accents: RotationStationAccent[] = ['primary', 'success', 'secondary', 'warm'];
    const created: RotationStation = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `Station ${customStations.length + 1}`,
      badge: 'Group Task',
      detail: 'Add classroom activity instructions…',
      accent: accents[customStations.length % accents.length],
    };
    setCustomStations((prev) => [...prev, created]);
  };

  const handleMoveStation = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= customStations.length) return;
    setCustomStations((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleDeleteStation = (id: string) => {
    if (customStations.length <= 1) return;
    setCustomStations((prev) => prev.filter((s) => s.id !== id));
    setRotationStep(0);
  };

  const handleSaveStationsAndGroups = async () => {
    const parsedGroups = groupLabelsInput
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);
    const savedStations = await dataProvider.saveRotationStations(customStations);
    const savedGroups = await dataProvider.saveAbilityGroups(parsedGroups);
    setCustomStations(savedStations);
    setAbilityGroups(savedGroups);
    setGroupLabelsInput(savedGroups.join(', '));
    setRotationStep(0);
    setEditingStations(false);
  };

  const handleResetStations = async () => {
    const reset = await dataProvider.resetRotationStations();
    setCustomStations(reset);
    setRotationStep(0);
  };

  const handleSaveGroupReadingLog = async (log: GuidedReadingGroupLog) => {
    const updated = await dataProvider.saveGuidedReadingLog(log);
    setReadingLogs(updated);
  };

  const handleFlagGroupLearnerForSias = (log: GuidedReadingGroupLog) => {
    if (!onCreateSiasDraft) return;
    const groupLearners = learners.filter((l) => l.abilityGroup === log.groupName);
    const chosenId = siasLearnerByGroup[log.groupName] || groupLearners[0]?.id || learners[0]?.id || '';
    const gradeNum: FoundationGrade = capsPlan?.grade ?? 2;
    const termNum = capsPlan?.term ?? 1;
    onCreateSiasDraft({
      learnerId: chosenId,
      stage: 'SNA1',
      category: 'Literacy',
      summary: `Guided Reading (${log.groupName}, Grade ${gradeNum} Term ${termNum}) — Reader: "${log.currentReader || 'Class reader'}" (${log.readerLevel || 'Level TBD'}). Phonics/Sight focus: ${log.phonicsFocus || 'Decoding & fluency'}. Observation: ${log.observationNotes || 'Needs targeted small-group reading scaffolding.'}`,
      intervention:
        'Prioritise daily 10-minute Reading Mat phonics blending with decodable reader, visual word cards, and parent reading check-in (local DBE SIAS SNA 1).',
    });
  };

  const handleRotateHelpers = async () => {
    const updated = await dataProvider.rotateHelperRoster();
    setHelperState(updated);
  };

  const handleToggleReminder = (text: string) => {
    setSelectedReminders((prev) =>
      prev.includes(text) ? prev.filter((item) => item !== text) : [...prev, text],
    );
  };

  const activeNoticeText = useMemo(() => {
    if (reformattedNotice && reformattedNotice.trim()) {
      return reformattedNotice;
    }
    if (noticeMode === 'custom') {
      const remindersBlock = [
        ...selectedReminders,
        ...(customReminder.trim() ? [customReminder.trim()] : []),
      ];
      if (!customMessageDraft.trim() && remindersBlock.length === 0) {
        return '';
      }
      return [
        customMessageDraft.trim(),
        ...(remindersBlock.length > 0
          ? ['', ...remindersBlock.map((r) => `• ${r}`)]
          : []),
      ]
        .filter((line, idx, arr) => !(line === '' && (idx === 0 || arr[idx - 1] === '')))
        .join('\n');
    }
    return parentNoticeDraft;
  }, [
    customMessageDraft,
    customReminder,
    noticeMode,
    parentNoticeDraft,
    reformattedNotice,
    selectedReminders,
  ]);

  const handleReformatParentNotice = async () => {
    if (!capsPlan) return;
    const rawSource =
      noticeMode === 'custom'
        ? [
            customMessageDraft.trim(),
            ...selectedReminders,
            ...(customReminder.trim() ? [customReminder.trim()] : []),
          ]
            .filter(Boolean)
            .join('\n')
        : parentNoticeDraft;

    if (!rawSource.trim()) {
      setReformatStatus(
        lang === 'af'
          ? 'Tik eers jou boodskap of notas in.'
          : 'Type a custom message or notes first.',
      );
      return;
    }

    setReformatting(true);
    setReformatStatus(null);
    try {
      const classLabel = settings?.className?.trim() || `Grade ${capsPlan.grade}`;
      const res = await reformatParentNoticeWithAi({
        sourceText: rawSource,
        style: reformatStyle,
        language: noticeLanguage,
        classLabel,
        schoolName: settings?.schoolName,
        teacherName: settings?.teacherName,
        learners,
      });
      if (res.formatted) {
        setReformattedNotice(res.formatted);
      }
      setReformatStatus(res.note);
    } finally {
      setReformatting(false);
    }
  };

  const handleCopyParentNotice = async () => {
    const textToCopy = activeNoticeText || parentNoticeDraft;
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 1800);
  };

  if (loading || !capsPlan) {
    return (
      <div className="page-stack">
        <div className="surface-card" style={{ padding: '1.5rem' }}>
          Loading Morning Ring workspace…
        </div>
      </div>
    );
  }

  const birthdaysThisWeek = helperState?.birthdaysThisWeek ?? [];
  const leadBirthday = birthdaysThisWeek[0] ?? null;

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">{t('morning.title')}</h1>
          <p className="page-subtitle">
            {t('topbar.grade')} {capsPlan.grade} ({capsPlan.className}) • Term {capsPlan.term} Week{' '}
            {capsPlan.week} • Theme: <strong>{capsPlan.lifeSkillsTheme}</strong>
          </p>
        </div>

        <button
          type="button"
          className="action-btn"
          onClick={() => void handleReliefPack()}
          disabled={reliefBusy}
          title="Ready-to-print 2-page substitute teacher guide"
        >
          <Users size={14} /> {reliefBusy ? t('morning.building') : t('morning.reliefPack')}
        </button>

        <button
          type="button"
          className={`action-btn ${showRotationBoard ? 'action-btn--primary' : ''}`.trim()}
          aria-expanded={showRotationBoard}
          onClick={() => setShowRotationBoard((prev) => !prev)}
        >
          <RefreshCw size={14} />
          {showRotationBoard ? t('morning.rotationOn') : t('morning.rotationShow')}
        </button>
      </div>

      {/* 2-Minute First-Time Setup & Clearable Sample Grade 2/3 Classroom Toggle */}
      {(learners.length === 0 || sampleActive) && (
        <section
          className="classroom-widget-card"
          aria-label="2-Minute Quick Setup and Sample Classroom"
          style={{
            borderColor: sampleActive ? 'var(--accent-warm)' : 'var(--accent-primary)',
          }}
        >
          <div className="classroom-widget-header">
            <div>
              <h2 className="classroom-widget-title">
                <Sparkles size={16} className="accent-primary" />{' '}
                {sampleActive
                  ? `Sample Grade ${capsPlan.grade} Classroom Active (32 Demo Learners)`
                  : '2-Minute First-Time Setup • Preview with Sample Classroom'}
              </h2>
              <p className="page-subtitle">
                {sampleActive
                  ? 'You are exploring sample learners, rotations, reading logs, and parent notices. Wipe cleanly whenever you are ready for your real class.'
                  : 'Clean Production Mode starts with zero dummy learners. Set your grade above, import your class list, or load a clearable Grade 2/3 sample classroom to try every feature right away.'}
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {!sampleActive ? (
                <>
                  <button
                    type="button"
                    className="action-btn action-btn--primary"
                    onClick={() => void dataProvider.loadSampleClassroom(2)}
                  >
                    Load Sample Grade 2 Classroom
                  </button>
                  <button
                    type="button"
                    className="action-btn"
                    onClick={() => void dataProvider.loadSampleClassroom(3)}
                  >
                    Load Sample Grade 3 Classroom
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="action-btn action-btn--primary"
                  onClick={() => void dataProvider.clearSampleClassroom()}
                >
                  <Trash2 size={14} /> Clear Sample Data
                </button>
              )}
            </div>
          </div>

          {!sampleActive && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '0.55rem',
                fontSize: '0.79rem',
                color: 'var(--text-secondary)',
              }}
            >
              <div className="inset-panel" style={{ padding: '0.55rem 0.7rem' }}>
                <strong>1. Pick Grade &amp; Language:</strong> Choose Grade 1–3 and EN/AF in the top bar.
              </div>
              <div className="inset-panel" style={{ padding: '0.55rem 0.7rem' }}>
                <strong>2. Add Learners or Try Sample:</strong> Paste from Excel/CEMIS in Class List or click Load Sample above.
              </div>
              <div className="inset-panel" style={{ padding: '0.55rem 0.7rem' }}>
                <strong>3. Teach &amp; Print:</strong> Customize your Timetable, Station Board, Worksheets &amp; Parent Notices.
              </div>
            </div>
          )}
        </section>
      )}

      {/* Projector-Friendly Morning Ring Card */}
      <section className="morning-ring-card" aria-label="Classroom Morning Ring Board">
        <div className="morning-ring-top">
          <div>
            <div className="projector-date-kicker">
              <CalendarDays size={15} aria-hidden="true" />
              <span>Good Morning Grade {capsPlan.grade} • Projector View</span>
            </div>
            <h2 className="projector-date-heading">{formattedDate}</h2>
          </div>

          <div className="projector-meta-pills">
            <div className="school-day-pill" aria-label="School day counter">
              <span>School Day {schoolDay} / 200</span>
              <button
                type="button"
                onClick={() => setSchoolDay((d) => Math.max(1, d - 1))}
                aria-label="Decrease school day"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => setSchoolDay((d) => Math.min(200, d + 1))}
                aria-label="Increase school day"
              >
                +
              </button>
            </div>

            <div className="birthday-pill">
              <Cake size={16} aria-hidden="true" />
              <span>
                {leadBirthday
                  ? `${leadBirthday.isToday ? 'Happy Birthday Today:' : 'Birthday This Week:'} ${leadBirthday.learner.firstName} ${leadBirthday.learner.lastName}${
                      birthdaysThisWeek.length > 1 ? ` (+${birthdaysThisWeek.length - 1})` : ''
                    }`
                  : learners.length === 0
                    ? 'Birthdays: Add learners in Class List'
                    : 'No learner birthdays this week'}
              </span>
            </div>
          </div>
        </div>

        <div className="morning-ring-grid">
          <div className="ring-subpanel">
            <div className="ring-subpanel-label">
              <span>Today&apos;s Weather Chart</span>
              <span style={{ color: 'var(--accent-primary)' }}>
                {WEATHER_OPTIONS.find((w) => w.id === weather)?.label}
              </span>
            </div>

            <div className="weather-options" role="radiogroup" aria-label="Select today's weather">
              {WEATHER_OPTIONS.map((opt) => {
                const active = opt.id === weather;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`weather-btn ${active ? 'weather-btn--active' : ''}`.trim()}
                    onClick={() => setWeather(opt.id)}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="ring-subpanel">
            <div className="ring-subpanel-label">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Timer size={15} aria-hidden="true" /> Morning Activity Timer
              </span>
              <div className="timer-presets" aria-label="Timer duration presets">
                {TIMER_PRESETS_MINUTES.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    className={`timer-preset-btn ${
                      presetMinutes === mins ? 'timer-preset-btn--active' : ''
                    }`.trim()}
                    onClick={() => handleSelectPreset(mins)}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            <div className="timer-display-row">
              <div
                className={`timer-readout ${secondsLeft === 0 ? 'timer-readout--done' : ''}`.trim()}
                aria-live="off"
              >
                {formatTimer(secondsLeft)}
              </div>

              <div className="timer-controls">
                {!timerRunning ? (
                  <button
                    type="button"
                    className="action-btn action-btn--primary"
                    onClick={() => setTimerRunning(true)}
                    disabled={secondsLeft === 0}
                  >
                    <Play size={14} /> Start
                  </button>
                ) : (
                  <button
                    type="button"
                    className="action-btn"
                    onClick={() => setTimerRunning(false)}
                  >
                    <Pause size={14} /> Pause
                  </button>
                )}

                <button type="button" className="action-btn" onClick={handleResetTimer}>
                  <RotateCcw size={14} /> Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Guided Reading & Station Rotation Board */}
      {showRotationBoard && (
        <section className="rotation-board-card" aria-label="Guided Reading and Station Rotation Board">
          <div className="rotation-board-header">
            <div>
              <h2 className="rotation-board-title">
                <BookOpen size={17} className="accent-primary" />
                Guided Reading &amp; Station Rotation Board
              </h2>
              <p className="page-subtitle">
                Grade {capsPlan.grade} groups rotating across {rotationStations.length} active
                station{rotationStations.length === 1 ? '' : 's'} • Round{' '}
                {(rotationStep % Math.max(1, rotationStations.length)) + 1} of{' '}
                {Math.max(1, rotationStations.length)}
              </p>
            </div>

            <div className="rotation-board-controls">
              <button
                type="button"
                className={`action-btn ${editingStations ? 'action-btn--primary' : ''}`.trim()}
                onClick={() => setEditingStations((prev) => !prev)}
                title="Customize stations and ability group labels"
              >
                <Pencil size={13} /> {editingStations ? 'Editing Stations' : 'Edit Stations'}
              </button>
              <div className="timer-presets" role="group" aria-label="Station timer length">
                {STATION_TIMER_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    className={`timer-preset-btn ${
                      stationMinutes === mins ? 'timer-preset-btn--active' : ''
                    }`.trim()}
                    onClick={() => handleSelectStationMinutes(mins)}
                  >
                    {mins} min
                  </button>
                ))}
              </div>

              <span
                className={`station-timer-pill ${
                  stationSecondsLeft === 0 ? 'station-timer-pill--done' : ''
                }`.trim()}
              >
                <Timer size={14} /> {formatTimer(stationSecondsLeft)}
              </span>

              {!stationTimerRunning ? (
                <button
                  type="button"
                  className="action-btn"
                  onClick={() => setStationTimerRunning(true)}
                  disabled={stationSecondsLeft === 0}
                >
                  <Play size={14} /> Start
                </button>
              ) : (
                <button
                  type="button"
                  className="action-btn"
                  onClick={() => setStationTimerRunning(false)}
                >
                  <Pause size={14} /> Pause
                </button>
              )}

              <button
                type="button"
                className="action-btn"
                onClick={() => {
                  setStationTimerRunning(false);
                  setStationSecondsLeft(stationMinutes * 60);
                }}
                aria-label="Reset station timer"
              >
                <RotateCcw size={14} />
              </button>

              <button
                type="button"
                className="action-btn action-btn--primary"
                onClick={handleRotateGroups}
              >
                <RefreshCw size={14} /> Rotate Groups
              </button>
            </div>
          </div>

          {editingStations && (
            <div
              className="inset-panel"
              style={{
                padding: '0.9rem 1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                borderColor: 'var(--accent-primary)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                }}
              >
                <strong style={{ fontSize: '0.88rem' }}>
                  Customize Rotation Stations &amp; Ability Group Labels
                </strong>
                <div style={{ display: 'inline-flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <button type="button" className="action-btn" onClick={handleAddStation}>
                    <Plus size={13} /> Add Station
                  </button>
                  <button
                    type="button"
                    className="action-btn"
                    onClick={() => void handleResetStations()}
                  >
                    <RotateCcw size={13} /> Reset Default
                  </button>
                  <button
                    type="button"
                    className="action-btn action-btn--primary"
                    onClick={() => void handleSaveStationsAndGroups()}
                  >
                    <Check size={13} /> Save Stations
                  </button>
                </div>
              </div>

              <div className="control-group">
                <label htmlFor="mr-group-labels" className="control-label">
                  Ability Group Labels (comma-separated, e.g. Lions, Zebras, Springboks, Cheetahs)
                </label>
                <input
                  id="mr-group-labels"
                  type="text"
                  className="theme-input"
                  value={groupLabelsInput}
                  onChange={(e) => setGroupLabelsInput(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {customStations.map((st, idx) => (
                  <div
                    key={st.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.1fr 0.8fr 1.6fr 0.7fr auto',
                      gap: '0.45rem',
                      alignItems: 'center',
                    }}
                  >
                    <input
                      type="text"
                      className="theme-input"
                      value={st.title}
                      onChange={(e) => handleUpdateStationField(st.id, { title: e.target.value })}
                      placeholder="Station name"
                      aria-label={`Station ${idx + 1} name`}
                    />
                    <input
                      type="text"
                      className="theme-input"
                      value={st.badge}
                      onChange={(e) => handleUpdateStationField(st.id, { badge: e.target.value })}
                      placeholder="Badge (e.g. Teacher-Led)"
                      aria-label={`Station ${idx + 1} badge`}
                    />
                    <input
                      type="text"
                      className="theme-input"
                      value={st.detail}
                      onChange={(e) => handleUpdateStationField(st.id, { detail: e.target.value })}
                      placeholder="Activity description"
                      aria-label={`Station ${idx + 1} activity`}
                    />
                    <select
                      className="control-select"
                      value={st.accent}
                      onChange={(e) =>
                        handleUpdateStationField(st.id, {
                          accent: e.target.value as RotationStationAccent,
                        })
                      }
                      aria-label={`Station ${idx + 1} colour`}
                    >
                      <option value="primary">Cyan</option>
                      <option value="success">Green</option>
                      <option value="secondary">Violet</option>
                      <option value="warm">Coral</option>
                    </select>
                    <div style={{ display: 'inline-flex', gap: '0.2rem' }}>
                      <button
                        type="button"
                        className="drawer-close-btn"
                        disabled={idx === 0}
                        onClick={() => handleMoveStation(idx, -1)}
                        title="Move station earlier"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="drawer-close-btn"
                        disabled={idx === customStations.length - 1}
                        onClick={() => handleMoveStation(idx, 1)}
                        title="Move station later"
                      >
                        <ArrowDown size={13} />
                      </button>
                      {customStations.length > 1 && (
                        <button
                          type="button"
                          className="drawer-close-btn"
                          onClick={() => handleDeleteStation(st.id)}
                          title="Delete station"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div
            className="station-grid"
            style={{
              gridTemplateColumns:
                rotationStations.length > 4
                  ? 'repeat(auto-fit, minmax(210px, 1fr))'
                  : undefined,
            }}
          >
            {rotationStations.map((station, index) => (
              <article
                key={station.id}
                className={`station-card station-card--${station.accent}`}
              >
                <div className="station-card-top">
                  <span className="station-number">Station {index + 1}</span>
                  <span className="station-type-badge">{station.badge}</span>
                </div>
                <h3 className="station-title">{station.title}</h3>
                <div
                  className={`station-group-pill ${
                    station.isExtensionSlot ? 'station-group-pill--muted' : ''
                  }`.trim()}
                >
                  <span>{station.assignedGroup}</span>
                  {!station.isExtensionSlot && station.memberCount > 0 && (
                    <span className="station-group-count">{station.memberCount}</span>
                  )}
                </div>
                <p className="station-detail">{station.detail}</p>
              </article>
            ))}
          </div>
          <div
            style={{
              paddingTop: '0.75rem',
              borderTop: '1px solid var(--border-default)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
              }}
            >
              <strong style={{ fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <BookOpen size={15} className="accent-secondary" /> Guided Reading Group Tracker
                (Linked to Local DBE SIAS)
              </strong>
              <button
                type="button"
                className="action-btn"
                aria-expanded={showReadingTracker}
                onClick={() => setShowReadingTracker((p) => !p)}
              >
                {showReadingTracker ? (
                  <>
                    <ChevronUp size={14} /> Hide Reading Tracker
                  </>
                ) : (
                  <>
                    <ChevronDown size={14} /> Open Reading Group Tracker ({readingLogs.length})
                  </>
                )}
              </button>
            </div>

            {showReadingTracker && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '0.65rem',
                }}
              >
                {readingLogs.map((log) => {
                  const groupLearners = learners.filter((l) => l.abilityGroup === log.groupName);
                  const selectedLearnerId =
                    siasLearnerByGroup[log.groupName] || groupLearners[0]?.id || '';
                  return (
                    <div
                      key={log.groupName}
                      className="inset-panel"
                      style={{
                        padding: '0.75rem 0.85rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.45rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '0.88rem' }}>{log.groupName}</strong>
                        <span className="count-chip">{groupLearners.length} learners</span>
                      </div>

                      <input
                        type="text"
                        className="theme-input"
                        value={log.currentReader}
                        onChange={(e) =>
                          setReadingLogs((prev) =>
                            prev.map((item) =>
                              item.groupName === log.groupName
                                ? { ...item, currentReader: e.target.value }
                                : item,
                            ),
                          )
                        }
                        onBlur={() => void handleSaveGroupReadingLog(log)}
                        placeholder="Current reader / decodable book…"
                        aria-label={`${log.groupName} current reader`}
                      />

                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <input
                          type="text"
                          className="theme-input"
                          style={{ flex: 1 }}
                          value={log.readerLevel}
                          onChange={(e) =>
                            setReadingLogs((prev) =>
                              prev.map((item) =>
                                item.groupName === log.groupName
                                  ? { ...item, readerLevel: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          onBlur={() => void handleSaveGroupReadingLog(log)}
                          placeholder="Level (e.g. Level 5 Green)"
                          aria-label={`${log.groupName} reader level`}
                        />
                        <input
                          type="text"
                          className="theme-input"
                          style={{ flex: 1 }}
                          value={log.phonicsFocus}
                          onChange={(e) =>
                            setReadingLogs((prev) =>
                              prev.map((item) =>
                                item.groupName === log.groupName
                                  ? { ...item, phonicsFocus: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          onBlur={() => void handleSaveGroupReadingLog(log)}
                          placeholder="Phonics / sight focus…"
                          aria-label={`${log.groupName} phonics focus`}
                        />
                      </div>

                      <textarea
                        rows={2}
                        className="control-textarea"
                        value={log.observationNotes}
                        onChange={(e) =>
                          setReadingLogs((prev) =>
                            prev.map((item) =>
                              item.groupName === log.groupName
                                ? { ...item, observationNotes: e.target.value }
                                : item,
                            ),
                          )
                        }
                        onBlur={() => void handleSaveGroupReadingLog(log)}
                        placeholder="Quick group reading observation (saved locally)…"
                        aria-label={`${log.groupName} reading observation`}
                      />

                      {onCreateSiasDraft && (
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                          {groupLearners.length > 0 && (
                            <select
                              className="control-select"
                              style={{ flex: 1, minWidth: '130px' }}
                              aria-label={`Select ${log.groupName} learner for SIAS flag`}
                              value={selectedLearnerId}
                              onChange={(e) =>
                                setSiasLearnerByGroup((prev) => ({
                                  ...prev,
                                  [log.groupName]: e.target.value,
                                }))
                              }
                            >
                              {groupLearners.map((l) => (
                                <option key={l.id} value={l.id}>
                                  {l.firstName} {l.lastName}
                                </option>
                              ))}
                            </select>
                          )}
                          <button
                            type="button"
                            className="action-btn sna-trigger-btn"
                            onClick={() => handleFlagGroupLearnerForSias(log)}
                            title="Opens a pre-filled local DBE SIAS SNA 1 draft (zero external AI calls)"
                          >
                            <AlertTriangle size={13} /> Flag for SIAS Support
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Weekly Helpers & Birthdays + Collapsible Friday Parent Notice */}
      <section className="classroom-widgets-grid" aria-label="Classroom helpers and parent notice">
        {/* Class Helpers & Birthdays Widget */}
        <article className="classroom-widget-card">
          <div className="classroom-widget-header">
            <div>
              <h2 className="classroom-widget-title">
                <Award size={16} className="accent-warm" /> Class Helpers &amp; Birthdays
              </h2>
              <p className="page-subtitle">
                Auto-rotated weekly roles ({helperState?.weekLabel ?? 'This Week'})
              </p>
            </div>

            <button
              type="button"
              className="action-btn"
              onClick={() => void handleRotateHelpers()}
              disabled={learners.length === 0}
              title="Rotate helpers to the next set of learners"
            >
              <RefreshCw size={13} /> Rotate Duties
            </button>
          </div>

          <div className="helper-roster-grid">
            {(helperState?.assignments ?? []).map((item) => (
              <div key={item.role} className="helper-duty-tile">
                <span className="helper-role-badge" aria-hidden="true">
                  {ROLE_BADGE_SHORT[item.role]}
                </span>
                <div className="helper-duty-meta">
                  <span className="helper-role-label">{item.role}</span>
                  <strong className="helper-learner-name">
                    {item.learner
                      ? `${item.learner.firstName} ${item.learner.lastName}`
                      : 'Add learners in Class List'}
                  </strong>
                </div>
              </div>
            ))}
          </div>

          <div className="birthday-week-strip">
            <span className="birthday-week-label">
              <Cake size={14} className="accent-secondary" /> Birthdays This Week:
            </span>
            {birthdaysThisWeek.length === 0 ? (
              <span className="birthday-week-empty">
                {learners.length === 0
                  ? 'Add learner birthdays in Class List to highlight them here.'
                  : 'None this week (set Birthdays under Class List custom fields).'}
              </span>
            ) : (
              <div className="birthday-chip-list">
                {birthdaysThisWeek.map((item) => (
                  <span
                    key={item.learner.id}
                    className={`birthday-chip ${item.isToday ? 'birthday-chip--today' : ''}`.trim()}
                  >
                    {item.learner.firstName} {item.learner.lastName} •{' '}
                    {item.isToday ? 'Today!' : item.dateLabel}
                  </span>
                ))}
              </div>
            )}
          </div>
        </article>

        {/* Friday Parent Notice Quick-Copy & Custom Message AI Reformat Card */}
        <article className="classroom-widget-card">
          <div className="classroom-widget-header">
            <div>
              <h2 className="classroom-widget-title">
                <MessageSquareText size={16} className="accent-primary" /> {t('notice.title')}
              </h2>
              <p className="page-subtitle">
                {t('topbar.grade')} {capsPlan.grade} • Term {capsPlan.term} Week {capsPlan.week}
              </p>
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <button
                type="button"
                className="action-btn action-btn--primary"
                onClick={() => void handleCopyParentNotice()}
              >
                {copiedNotice ? (
                  <>
                    <Check size={14} /> {t('notice.copied')}
                  </>
                ) : (
                  <>
                    <Copy size={14} /> {t('notice.copyMessage')}
                  </>
                )}
              </button>
              <button
                type="button"
                className="action-btn"
                aria-expanded={parentNoticeOpen}
                onClick={() => setParentNoticeOpen((prev) => !prev)}
              >
                {parentNoticeOpen ? (
                  <>
                    <ChevronUp size={14} /> {t('notice.hide')}
                  </>
                ) : (
                  <>
                    <ChevronDown size={14} /> {t('notice.edit')}
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="parent-notice-popia-row">
            <span className="status-pill status-pill--on-track">
              <ShieldCheck size={13} /> {t('notice.popiaSafe')}
            </span>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              {t('notice.readyToPaste')}
            </span>
          </div>

          {!parentNoticeOpen ? (
            <p className="parent-notice-collapsed-preview">
              {reformattedNotice ? (
                <>
                  <strong>Reformatted ({noticeLanguage.toUpperCase()}):</strong>{' '}
                  {reformattedNotice.slice(0, 145)}
                  {reformattedNotice.length > 145 ? '…' : ''}
                </>
              ) : (
                <>
                  <strong>Focus:</strong>{' '}
                  {(capsPlan.subjects.homeLanguage.phonicsFocus ?? []).slice(0, 4).join(', ')} •{' '}
                  {capsPlan.subjects.mathematics.focusAreas[0]}
                  {selectedReminders.length > 0 || customReminder.trim()
                    ? ` • ${selectedReminders.length + (customReminder.trim() ? 1 : 0)} reminder(s) attached`
                    : ''}
                </>
              )}
            </p>
          ) : (
            <div className="parent-notice-editor">
              {/* Mode Toggle: Weekly CAPS Draft vs Custom Message */}
              <div className="filter-tabs" role="tablist" aria-label="Parent notice composer mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={noticeMode === 'auto'}
                  className={`filter-tab-btn ${noticeMode === 'auto' ? 'filter-tab-btn--active' : ''}`.trim()}
                  onClick={() => {
                    setNoticeMode('auto');
                    setReformattedNotice(null);
                  }}
                >
                  {t('notice.modeAuto')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={noticeMode === 'custom'}
                  className={`filter-tab-btn ${noticeMode === 'custom' ? 'filter-tab-btn--active' : ''}`.trim()}
                  onClick={() => {
                    setNoticeMode('custom');
                    setReformattedNotice(null);
                  }}
                >
                  {t('notice.modeCustom')}
                </button>
              </div>

              {noticeMode === 'custom' && (
                <textarea
                  rows={4}
                  className="control-textarea"
                  value={customMessageDraft}
                  onChange={(e) => {
                    setCustomMessageDraft(e.target.value);
                    setReformattedNotice(null);
                  }}
                  placeholder={t('notice.customPlaceholder')}
                  aria-label={t('notice.modeCustom')}
                />
              )}

              <div className="parent-reminder-chips" role="group" aria-label="Optional parent reminders">
                {QUICK_PARENT_REMINDERS.map((rem) => {
                  const active = selectedReminders.includes(rem);
                  return (
                    <button
                      key={rem}
                      type="button"
                      className={`toggle-pill-btn ${active ? 'toggle-pill-btn--active' : ''}`.trim()}
                      onClick={() => {
                        handleToggleReminder(rem);
                        setReformattedNotice(null);
                      }}
                    >
                      {active ? '✓ ' : '+ '}
                      {rem.replace(/^Please /, '').replace(/\.$/, '')}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                className="theme-input"
                value={customReminder}
                onChange={(e) => {
                  setCustomReminder(e.target.value);
                  setReformattedNotice(null);
                }}
                placeholder="Add optional teacher reminder (e.g. Civvies Day Friday R5)…"
                aria-label="Custom parent reminder"
              />

              {/* Reformat Style + Language Selector + Reformat with AI */}
              <div
                className="inset-panel"
                style={{
                  padding: '0.65rem 0.75rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'flex-end',
                  gap: '0.55rem',
                }}
              >
                <div className="control-group" style={{ flex: '1 1 155px' }}>
                  <label htmlFor="notice-style-select" className="control-label">
                    {t('notice.reformatStyle')}
                  </label>
                  <select
                    id="notice-style-select"
                    className="control-select"
                    value={reformatStyle}
                    onChange={(e) => setReformatStyle(e.target.value as ParentNoticeStyle)}
                  >
                    <option value="clean-structured">{t('notice.style.clean-structured')}</option>
                    <option value="shorten-whatsapp">{t('notice.style.shorten-whatsapp')}</option>
                    <option value="fix-grammar">{t('notice.style.fix-grammar')}</option>
                    <option value="warm-clear">{t('notice.style.warm-clear')}</option>
                  </select>
                </div>

                <div className="control-group" style={{ flex: '1 1 155px' }}>
                  <label htmlFor="notice-lang-select" className="control-label">
                    {t('notice.language')}
                  </label>
                  <select
                    id="notice-lang-select"
                    className="control-select"
                    value={noticeLanguage}
                    onChange={(e) => setNoticeLanguage(e.target.value as ParentNoticeLanguage)}
                  >
                    <option value="en">{t('notice.lang.en')}</option>
                    <option value="af">{t('notice.lang.af')}</option>
                    <option value="dual">{t('notice.lang.dual')}</option>
                  </select>
                </div>

                <button
                  type="button"
                  className="action-btn action-btn--primary"
                  onClick={() => void handleReformatParentNotice()}
                  disabled={reformatting}
                >
                  <Wand2 size={14} />
                  {reformatting ? t('notice.reformatting') : t('notice.reformatAi')}
                </button>

                {reformattedNotice && (
                  <button
                    type="button"
                    className="action-btn"
                    onClick={() => {
                      setReformattedNotice(null);
                      setReformatStatus(null);
                    }}
                  >
                    <RotateCcw size={13} /> {t('notice.resetDraft')}
                  </button>
                )}
              </div>

              {reformatStatus && (
                <div style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
                  {reformatStatus}
                </div>
              )}

              <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                POPIA: Do not enter learner names, ID numbers, or medical notes in AI prompts. Edit
                the final notice below before copying:
              </div>

              <textarea
                rows={7}
                className="parent-notice-preview"
                style={{ width: '100%', resize: 'vertical' }}
                value={activeNoticeText}
                onChange={(e) => setReformattedNotice(e.target.value)}
                placeholder={t('notice.customPlaceholder')}
                aria-label="Editable parent notice preview"
              />
            </div>
          )}
        </article>
      </section>

      {/* Today's School Timetable Strip (fed from School Timetable) */}
      {todayTimetableSlots.length > 0 && (
        <section className="classroom-widget-card" aria-label="Today's school timetable">
          <div className="classroom-widget-header">
            <div>
              <h2 className="classroom-widget-title">
                <CalendarClock size={16} className="accent-primary" /> Today&apos;s School Timetable
                ({todayWeekdayKey.charAt(0).toUpperCase() + todayWeekdayKey.slice(1)})
              </h2>
              <p className="page-subtitle">
                Synced from your customizable School Timetable ({todayTimetableSlots.length} slots)
              </p>
            </div>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '0.5rem',
            }}
          >
            {todayTimetableSlots.map((slot) => (
              <div
                key={slot.id}
                className="inset-panel"
                style={{
                  padding: '0.5rem 0.65rem',
                  borderLeft: `3px solid ${
                    slot.category === 'break'
                      ? 'var(--accent-warm)'
                      : slot.category === 'dismissal'
                        ? 'var(--accent-secondary)'
                        : slot.category === 'extracurricular'
                          ? 'var(--accent-success)'
                          : 'var(--accent-primary)'
                  }`,
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {slot.startTime} – {slot.endTime}
                </div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {slot.label}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Today's CAPS Focus Cards */}
      <section aria-label="Today's CAPS Focus">
        <div className="caps-focus-grid">
          <article className="focus-card">
            <div className="focus-card-header">
              <h3 className="focus-card-title">
                <Sparkles size={16} className="accent-primary" /> Phonics Focus
              </h3>
              <span className="count-chip">Grade {capsPlan.grade} HL</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              {capsPlan.subjects.homeLanguage.focusAreas[0]}
            </p>
            <div className="word-pill-list">
              {(capsPlan.subjects.homeLanguage.phonicsFocus ?? []).map((word) => (
                <span key={word} className="word-pill word-pill--primary">
                  {word}
                </span>
              ))}
            </div>
          </article>

          <article className="focus-card">
            <div className="focus-card-header">
              <h3 className="focus-card-title">
                <BookOpen size={16} className="accent-secondary" /> Sight Words
              </h3>
              <span className="count-chip">Term {capsPlan.term}</span>
            </div>
            <div className="word-pill-list">
              {(capsPlan.subjects.homeLanguage.sightWords ?? []).map((word) => (
                <span key={word} className="word-pill word-pill--secondary">
                  {word}
                </span>
              ))}
            </div>
          </article>

          <article className="focus-card">
            <div className="focus-card-header">
              <h3 className="focus-card-title">
                <Calculator size={16} className="accent-warm" /> Maths Focus
              </h3>
              <span className="count-chip">Grade {capsPlan.grade}</span>
            </div>
            <ul className="focus-bullet-list">
              {capsPlan.subjects.mathematics.focusAreas.map((area) => (
                <li key={area}>{area}</li>
              ))}
            </ul>
          </article>

          <article className="focus-card">
            <div className="focus-card-header">
              <h3 className="focus-card-title">
                <BookOpen size={16} className="accent-success" /> DBE Rainbow Workbook Pages
              </h3>
              <span className="count-chip">Term {capsPlan.term}</span>
            </div>
            <div className="workbook-ref-list">
              {allWorkbookRefs.slice(0, 4).map((ref) => (
                <div key={`${ref.subjectLabel}-${ref.pages}`} className="workbook-ref-item">
                  <div className="workbook-ref-top">
                    <span>{ref.subjectLabel}</span>
                    <span className="workbook-ref-pages">{ref.pages}</span>
                  </div>
                  <span className="workbook-ref-topic">{ref.topic}</span>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>

      {/* Quick One-Click Attendance Register */}
      <section className="attendance-card" aria-label="Quick learner attendance">
        <div className="attendance-toolbar">
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: '1rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <Users size={17} className="accent-primary" /> Quick Morning Register (Click to toggle)
            </h2>
            <p className="page-subtitle">
              Cycles Present → Late → Absent and updates Term {capsPlan.term} totals immediately.
            </p>
          </div>

          <div className="attendance-counts">
            <span className="count-chip count-chip--present">
              Present: {attendanceCounts.present}
            </span>
            <span className="count-chip count-chip--late">Late: {attendanceCounts.late}</span>
            <span className="count-chip count-chip--absent">Absent: {attendanceCounts.absent}</span>
          </div>
        </div>

        {learners.length === 0 ? (
          <div
            className="inset-panel"
            style={{ padding: '1.15rem', color: 'var(--text-secondary)', fontSize: '0.88rem' }}
          >
            Your Grade {capsPlan.grade} class list is currently empty. Open{' '}
            <strong>Class List</strong> from the left sidebar to type, paste from Excel/CEMIS, or
            upload a CSV class list.
          </div>
        ) : (
          <>
            <div className="filter-tabs" role="tablist" aria-label="Filter learners by ability group">
              {(['All', 'Lions', 'Zebras', 'Springboks'] as const).map((group) => (
                <button
                  key={group}
                  type="button"
                  role="tab"
                  aria-selected={groupFilter === group}
                  className={`filter-tab-btn ${
                    groupFilter === group ? 'filter-tab-btn--active' : ''
                  }`.trim()}
                  onClick={() => setGroupFilter(group)}
                >
                  {group === 'All' ? `All (${learners.length})` : group}
                </button>
              ))}
            </div>

            <div className="attendance-grid">
              {visibleLearners.map((learner) => {
                const status = learner.attendance.today;
                return (
                  <button
                    key={learner.id}
                    type="button"
                    onClick={() => void handleToggleAttendance(learner)}
                    className={`learner-att-btn learner-att-btn--${status}`}
                    title={`Click to change ${learner.firstName} ${learner.lastName}'s attendance`}
                  >
                    <span>
                      <span className="learner-att-name">
                        {learner.firstName} {learner.lastName}
                      </span>
                      <span className="learner-att-group">
                        {learner.abilityGroup} • {learner.anonymizedCode}
                      </span>
                    </span>
                    <span className={`att-status-tag att-status-tag--${status}`}>{status}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
