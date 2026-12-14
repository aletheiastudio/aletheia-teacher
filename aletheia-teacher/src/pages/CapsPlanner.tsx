import { useEffect, useState } from 'react';
import {
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
} from 'lucide-react';
import { getGradeCapsBundle, type GradeWeeklyCell } from '../data/capsCurriculum';
import {
  AFRIKAANS_KLANKE_PRESETS,
  JOLLY_PHONICS_GROUPS,
} from '../data/jollyPhonics';
import { useI18n } from '../i18n/LanguageContext';
import { dataProvider, WORKSPACE_CHANGE_EVENT } from '../services/dataProvider';
import type {
  AtpTermMilestone,
  CapsWeekPlan,
  ClassContext,
  DashboardSummary,
  RotationStation,
  SchoolTimetable,
  SubjectKey,
} from '../types/teacher';
import '../styles/pages.css';

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;
const SUBJECT_ORDER: SubjectKey[] = ['homeLanguage', 'fal', 'mathematics', 'lifeSkills'];

export function CapsPlanner() {
  const { t } = useI18n();
  const [capsPlan, setCapsPlan] = useState<CapsWeekPlan | null>(null);
  const [weeklySchedule, setWeeklySchedule] = useState<Record<SubjectKey, GradeWeeklyCell[]> | null>(
    null,
  );
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [context, setContext] = useState<ClassContext | null>(null);
  const [timetable, setTimetable] = useState<SchoolTimetable | null>(null);
  const [stations, setStations] = useState<RotationStation[]>([]);
  const [atpMilestones, setAtpMilestones] = useState<AtpTermMilestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJollyGroup, setSelectedJollyGroup] = useState<number>(6);
  const [selectedAfrPreset, setSelectedAfrPreset] = useState<string>(AFRIKAANS_KLANKE_PRESETS[0].id);

  const loadPlanner = async () => {
    const [plan, dashSummary, classCtx, loadedTimetable, loadedStations, loadedAtp] =
      await Promise.all([
        dataProvider.getCapsWeekPlan(),
        dataProvider.getDashboardSummary(),
        dataProvider.getClassContext(),
        dataProvider.getSchoolTimetable(),
        dataProvider.getRotationStations(),
        dataProvider.getAtpMilestones(),
      ]);
    const bundle = getGradeCapsBundle(classCtx.grade, classCtx.term, classCtx.className);
    setCapsPlan(plan);
    setWeeklySchedule(bundle.weeklySchedule);
    setSummary(dashSummary);
    setContext(classCtx);
    setTimetable(loadedTimetable);
    setStations(loadedStations);
    setAtpMilestones(loadedAtp);
    setLoading(false);
  };

  useEffect(() => {
    void loadPlanner();
    const handler = () => void loadPlanner();
    window.addEventListener(WORKSPACE_CHANGE_EVENT, handler);
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, handler);
  }, []);

  if (loading || !capsPlan || !summary || !context || !weeklySchedule) {
    return (
      <div className="page-stack">
        <div className="surface-card" style={{ padding: '1.5rem' }}>
          Loading CAPS &amp; ATP Weekly Planner…
        </div>
      </div>
    );
  }

  const totalHours = SUBJECT_ORDER.reduce(
    (sum, key) => sum + capsPlan.subjects[key].hoursPerWeek,
    0,
  );
  const totalWorkbookRefs = SUBJECT_ORDER.reduce(
    (sum, key) => sum + capsPlan.subjects[key].dbeWorkbookRefs.length,
    0,
  );

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">{t('planner.title')}</h1>
          <p className="page-subtitle">
            Grade {capsPlan.grade} ({capsPlan.className}) • Term {capsPlan.term} Week{' '}
            {capsPlan.week} • Theme: <strong>{capsPlan.lifeSkillsTheme}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
          <div className="filter-tabs" role="tablist" aria-label="Select CAPS Term">
            {([1, 2, 3, 4] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={capsPlan.term === t}
                className={`filter-tab-btn ${
                  capsPlan.term === t ? 'filter-tab-btn--active' : ''
                }`.trim()}
                onClick={() => void dataProvider.setActiveTerm(t)}
              >
                Term {t}
              </button>
            ))}
          </div>

          <span className="status-pill status-pill--on-track">
            <CheckCircle2 size={14} /> ATP Pacing On Track
          </span>
        </div>
      </div>

      {/* Top Row: CAPS/ATP Progress Bar + HOD Coverage Summary */}
      <div className="planner-top-grid">
        <section className="planner-card" aria-label="CAPS and ATP coverage progress">
          <div className="progress-header">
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
                <CalendarRange size={17} className="accent-primary" /> Grade {capsPlan.grade} Term{' '}
                {capsPlan.term} ATP Coverage
              </h2>
              <p className="page-subtitle">
                Foundation Phase CAPS outcomes across all 4 learning areas
              </p>
            </div>
            <span className="progress-percent">{summary.atpCompletionPercent}%</span>
          </div>

          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={summary.atpCompletionPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall ATP coverage percentage"
          >
            <div
              className="progress-fill progress-fill--success"
              style={{ width: `${summary.atpCompletionPercent}%` }}
            />
          </div>

          <div className="subject-progress-grid">
            {SUBJECT_ORDER.map((key) => {
              const subj = capsPlan.subjects[key];
              const pct = Math.round((subj.completedOutcomes / subj.totalOutcomes) * 100);
              return (
                <div key={key} className="subject-progress-item">
                  <div className="subject-progress-top">
                    <span>{subj.label.split(' (')[0]}</span>
                    <span style={{ color: 'var(--accent-primary)' }}>
                      {subj.completedOutcomes}/{subj.totalOutcomes} ({pct}%)
                    </span>
                  </div>
                  <div className="mini-progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="planner-card" aria-label="HOD coverage summary">
          <div className="progress-header">
            <h2
              style={{
                margin: 0,
                fontSize: '1rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <ClipboardCheck size={17} className="accent-secondary" /> HOD Coverage Summary
            </h2>
            <span className="status-pill status-pill--on-track">
              <FileCheck2 size={13} /> Ready for Sign-Off
            </span>
          </div>

          <div className="hod-summary-list">
            <div className="hod-metric-row">
              <span className="hod-metric-label">Teacher &amp; Class</span>
              <span className="hod-metric-value">
                {context.teacherName || 'Teacher'} • Grade {context.grade} ({context.className})
              </span>
            </div>
            <div className="hod-metric-row">
              <span className="hod-metric-label">CAPS Weekly Allocation</span>
              <span className="hod-metric-value">
                {totalHours} hrs (HL {capsPlan.subjects.homeLanguage.hoursPerWeek} • M{' '}
                {capsPlan.subjects.mathematics.hoursPerWeek} • LS{' '}
                {capsPlan.subjects.lifeSkills.hoursPerWeek} • FAL{' '}
                {capsPlan.subjects.fal.hoursPerWeek})
              </span>
            </div>
            <div className="hod-metric-row">
              <span className="hod-metric-label">DBE Rainbow Workbooks</span>
              <span className="hod-metric-value">{totalWorkbookRefs} page sets mapped</span>
            </div>
            <div className="hod-metric-row">
              <span className="hod-metric-label">Learners On Track (Level 4+)</span>
              <span className="hod-metric-value">
                {summary.onTrackCount} / {summary.totalLearners} learners
              </span>
            </div>
            <div className="hod-metric-row">
              <span className="hod-metric-label">Active SIAS Support Plans</span>
              <span className="hod-metric-value">{summary.siasActiveCount} documented</span>
            </div>
            {timetable && (
              <div className="hod-metric-row">
                <span className="hod-metric-label">School Timetable</span>
                <span className="hod-metric-value">
                  Mon {timetable.days.monday[0]?.startTime ?? '07:45'}–
                  {timetable.days.monday.find((s) => s.category === 'dismissal')?.endTime ?? '13:30'} •
                  Fri close {timetable.days.friday.find((s) => s.category === 'dismissal')?.endTime ?? '13:00'}
                </span>
              </div>
            )}
            {stations.length > 0 && (
              <div className="hod-metric-row">
                <span className="hod-metric-label">Reading Rotation Stations</span>
                <span className="hod-metric-value">
                  {stations.length} active ({stations.map((s) => s.title).slice(0, 3).join(', ')}
                  {stations.length > 3 ? ` +${stations.length - 3}` : ''})
                </span>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Monday–Friday Weekly Schedule Grid */}
      <section aria-label="Monday to Friday CAPS weekly schedule">
        <div className="weekly-grid-wrapper">
          <table className="weekly-grid-table">
            <thead>
              <tr>
                <th>Learning Area</th>
                {WEEK_DAYS.map((day) => (
                  <th key={day}>{day}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SUBJECT_ORDER.map((subjectKey) => {
                const subj = capsPlan.subjects[subjectKey];
                const cells = weeklySchedule[subjectKey];
                return (
                  <tr key={subjectKey}>
                    <th scope="row" className="weekly-subject-cell">
                      <span className="weekly-subject-name">{subj.label.split(' (')[0]}</span>
                      <span className="weekly-subject-hours">{subj.hoursPerWeek} hrs / week</span>
                    </th>
                    {cells.map((cell, index) => (
                      <td key={`${subjectKey}-${WEEK_DAYS[index]}`}>
                        <p className="weekly-cell-title">{cell.title}</p>
                        <p className="weekly-cell-detail">{cell.detail}</p>
                        <span className="weekly-cell-tag">{cell.tag}</span>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      {/* Termly ATP / Pacing Progress Tracker (Terms 1–4) */}
      <section className="planner-card" aria-label="Termly ATP Pacing Progress Tracker">
        <div className="progress-header">
          <div>
            <h2 style={{ margin: 0, fontSize: '1rem' }}>
              Termly ATP / Pacing Tracker (Terms 1–4)
            </h2>
            <p className="page-subtitle" style={{ margin: 0 }}>
              Click milestones to track Foundation Phase pacing across the year and spot topics
              falling behind before moderation.
            </p>
          </div>
          {(() => {
            const doneCount = atpMilestones.filter((m) => m.completed).length;
            const totalCount = Math.max(1, atpMilestones.length);
            const pct = Math.round((doneCount / totalCount) * 100);
            return (
              <span
                className={`status-pill ${pct >= 25 ? 'status-pill--on-track' : 'status-pill--attention'}`}
              >
                {doneCount}/{totalCount} Milestones ({pct}%)
              </span>
            );
          })()}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '0.75rem',
          }}
        >
          {([1, 2, 3, 4] as const).map((termNum) => {
            const termItems = atpMilestones.filter((m) => m.term === termNum);
            const termDone = termItems.filter((m) => m.completed).length;
            const behind = termNum < context.term && termDone < termItems.length;
            return (
              <div
                key={termNum}
                className="inset-panel"
                style={{
                  padding: '0.75rem 0.85rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  borderColor: behind
                    ? 'var(--accent-warm)'
                    : termNum === context.term
                      ? 'var(--accent-primary)'
                      : undefined,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '0.86rem' }}>Term {termNum}</strong>
                  <span
                    className={`status-pill ${
                      behind
                        ? 'status-pill--attention'
                        : termDone === termItems.length && termItems.length > 0
                          ? 'status-pill--on-track'
                          : ''
                    }`.trim()}
                    style={{ fontSize: '0.7rem' }}
                  >
                    {behind ? 'Behind' : `${termDone}/${termItems.length}`}
                  </span>
                </div>

                {termItems.map((m) => (
                  <label
                    key={m.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.45rem',
                      fontSize: '0.77rem',
                      cursor: 'pointer',
                      color: m.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                      textDecoration: m.completed ? 'line-through' : 'none',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={m.completed}
                      onChange={() => {
                        void dataProvider.toggleAtpMilestone(m.id).then(setAtpMilestones);
                      }}
                    />
                    <span>{m.title}</span>
                  </label>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      {/* Jolly Phonics Groups 1–7 & Afrikaans Klanke Pacing Reference */}
      <section className="planner-card" aria-label="Jolly Phonics and Afrikaans Klanke progression">
        <div className="progress-header">
          <h2 style={{ margin: 0, fontSize: '1rem' }}>
            Jolly Phonics (Groups 1–7) &amp; Afrikaans Klanke Reference
          </h2>
          <span className="count-chip">Dual HL / FAL Ready</span>
        </div>

        <div className="filter-tabs" role="tablist" aria-label="Jolly Phonics Groups 1 to 7" style={{ flexWrap: 'wrap' }}>
          {JOLLY_PHONICS_GROUPS.map((g) => (
            <button
              key={g.group}
              type="button"
              role="tab"
              aria-selected={selectedJollyGroup === g.group}
              className={`filter-tab-btn ${
                selectedJollyGroup === g.group ? 'filter-tab-btn--active' : ''
              }`.trim()}
              onClick={() => setSelectedJollyGroup(g.group)}
            >
              Group {g.group}
            </button>
          ))}
        </div>

        {(() => {
          const activeGroup =
            JOLLY_PHONICS_GROUPS.find((g) => g.group === selectedJollyGroup) ??
            JOLLY_PHONICS_GROUPS[0];
          const activeAfr =
            AFRIKAANS_KLANKE_PRESETS.find((a) => a.id === selectedAfrPreset) ??
            AFRIKAANS_KLANKE_PRESETS[0];
          return (
            <div className="planner-top-grid" style={{ marginTop: '0.25rem' }}>
              <div className="inset-panel" style={{ padding: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <strong style={{ fontSize: '0.88rem' }}>{activeGroup.label}</strong>
                <div className="word-pill-list">
                  {activeGroup.sounds.map((s) => (
                    <span key={s} className="word-pill word-pill--primary">
                      {s}
                    </span>
                  ))}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  <strong>Blending Words:</strong> {activeGroup.blendWords.join(' • ')}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  <strong>Tricky Words:</strong> {activeGroup.trickyWords.join(' • ')}
                </div>
              </div>

              <div className="inset-panel" style={{ padding: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.88rem' }}>Afrikaans Klanke (HL / FAL)</strong>
                  <select
                    className="control-select"
                    style={{ width: 'auto', maxWidth: '240px' }}
                    aria-label="Select Afrikaans klanke preset"
                    value={selectedAfrPreset}
                    onChange={(e) => setSelectedAfrPreset(e.target.value)}
                  >
                    {AFRIKAANS_KLANKE_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="word-pill-list">
                  {activeAfr.klanke.map((k) => (
                    <span key={k} className="word-pill word-pill--secondary">
                      {k}
                    </span>
                  ))}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  <strong>Woorde:</strong> {activeAfr.woorde.join(' • ')}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  <strong>Sigwoorde:</strong> {activeAfr.sigwoorde.join(' • ')}
                </div>
              </div>
            </div>
          );
        })()}
      </section>
    </div>
  );
}
