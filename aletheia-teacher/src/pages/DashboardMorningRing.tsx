import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  BookOpen,
  Cake,
  Calculator,
  CalendarDays,
  Cloud,
  CloudRain,
  CloudSun,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Timer,
  Users,
  Wind,
} from 'lucide-react';
import { dataProvider } from '../services/dataProvider';
import type {
  AbilityGroup,
  AttendanceStatus,
  CapsWeekPlan,
  Learner,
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

const NEXT_ATTENDANCE: Record<AttendanceStatus, AttendanceStatus> = {
  present: 'late',
  late: 'absent',
  absent: 'present',
};

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function DashboardMorningRing() {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [capsPlan, setCapsPlan] = useState<CapsWeekPlan | null>(null);
  const [loading, setLoading] = useState(true);

  // Morning Ring projector state
  const [weather, setWeather] = useState<WeatherId>('sunny');
  const [schoolDay, setSchoolDay] = useState<number>(19);

  // Rotation timer state
  const [presetMinutes, setPresetMinutes] = useState<number>(15);
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Attendance filter
  const [groupFilter, setGroupFilter] = useState<AbilityGroup | 'All'>('All');

  useEffect(() => {
    let active = true;
    Promise.all([dataProvider.getLearners(), dataProvider.getCapsWeekPlan()]).then(
      ([loadedLearners, loadedPlan]) => {
        if (!active) return;
        setLearners(loadedLearners);
        setCapsPlan(loadedPlan);
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!timerRunning) {
      return;
    }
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

  const allWorkbookRefs = useMemo(() => {
    if (!capsPlan) return [];
    return Object.values(capsPlan.subjects).flatMap((subject) =>
      subject.dbeWorkbookRefs.map((ref) => ({
        subjectLabel: subject.label.split(' (')[0],
        ...ref,
      })),
    );
  }, [capsPlan]);

  if (loading || !capsPlan) {
    return (
      <div className="page-stack">
        <div className="surface-card" style={{ padding: '1.5rem' }}>
          Loading Grade 2B Morning Ring workspace…
        </div>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Morning Ring &amp; Today</h1>
          <p className="page-subtitle">
            Grade {capsPlan.grade}
            {capsPlan.className} • Term {capsPlan.term} Week {capsPlan.week} • Theme:{' '}
            <strong>{capsPlan.lifeSkillsTheme}</strong>
          </p>
        </div>
      </div>

      {/* Projector-Friendly Morning Ring Card */}
      <section className="morning-ring-card" aria-label="Classroom Morning Ring Board">
        <div className="morning-ring-top">
          <div>
            <div className="projector-date-kicker">
              <CalendarDays size={15} aria-hidden="true" />
              <span>Good Morning Grade 2B • Projector View</span>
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
              <span>Birthday Highlight: Amahle Dlamini (Turns 8!)</span>
            </div>
          </div>
        </div>

        <div className="morning-ring-grid">
          {/* Weather Selector */}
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

          {/* Rotation Timer */}
          <div className="ring-subpanel">
            <div className="ring-subpanel-label">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Timer size={15} aria-hidden="true" /> Group Rotation Timer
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

      {/* Today's CAPS Focus Cards */}
      <section aria-label="Today's CAPS Focus">
        <div className="caps-focus-grid">
          <article className="focus-card">
            <div className="focus-card-header">
              <h3 className="focus-card-title">
                <Sparkles size={16} className="accent-primary" /> Phonics Focus (sh- / -sh)
              </h3>
              <span className="count-chip">Home Language</span>
            </div>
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
              <span className="count-chip">Week {capsPlan.week}</span>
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
              <span className="count-chip">0–50 &amp; Coins</span>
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
              Cycles Present → Late → Absent and updates Term 1 totals immediately.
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
                onClick={() => handleToggleAttendance(learner)}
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
      </section>
    </div>
  );
}
