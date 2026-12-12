import { useEffect, useState } from 'react';
import {
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
} from 'lucide-react';
import { dataProvider } from '../services/dataProvider';
import type {
  CapsWeekPlan,
  ClassContext,
  DashboardSummary,
  SubjectKey,
} from '../types/teacher';
import '../styles/pages.css';

interface WeeklyCell {
  title: string;
  detail: string;
  tag: string;
}

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;

const WEEKLY_SCHEDULE: Record<SubjectKey, WeeklyCell[]> = {
  homeLanguage: [
    {
      title: 'Introduce sh- digraph',
      detail: 'Shared reading Big Book, oral blending (ship, shop, shell), handwriting s & h.',
      tag: 'DBE p. 18',
    },
    {
      title: 'Final -sh words & Sight Words',
      detail: 'Word-building tiles (fish, dish, wish) + sight words (she, should, show).',
      tag: 'DBE p. 19',
    },
    {
      title: 'Group Guided Reading',
      detail: 'Lions, Zebras & Springboks mat rotations; sentence matching with sh- words.',
      tag: 'DBE p. 20',
    },
    {
      title: 'Shared & Personal Writing',
      detail: 'Write 3–4 news sentences using capital letters, full stops, and sh- vocabulary.',
      tag: 'DBE p. 22',
    },
    {
      title: 'Phonics Dictation & Review',
      detail: 'Informal 8-word sh- / -sh check, story retell, and library book swap.',
      tag: 'DBE p. 23',
    },
  ],
  fal: [
    {
      title: 'Greetings & Action Rhyme',
      detail: 'Listening & speaking circle; classroom object flashcards and call-and-response.',
      tag: 'Oral 30m',
    },
    {
      title: 'Picture Story Vocabulary',
      detail: 'Shared picture talk on healthy habits; point-and-name familiar items.',
      tag: 'DBE p. 12',
    },
    {
      title: '2-Step Instructions Game',
      detail: 'Total Physical Response (Simon Says) using classroom verbs and body parts.',
      tag: 'DBE p. 13',
    },
    {
      title: 'Paired Dialogue Practice',
      detail: 'Short partner greetings and describing favourite healthy foods.',
      tag: 'DBE p. 14',
    },
    {
      title: 'Song & Oral Recap',
      detail: 'Repeat Week 4 rhyme with gestures and quick picture vocabulary check.',
      tag: 'Oral Check',
    },
  ],
  mathematics: [
    {
      title: 'Number Range 0–50',
      detail: 'Count forwards & backwards to 50; tens & units grouping with bead strings.',
      tag: 'DBE p. 16',
    },
    {
      title: 'Skip Counting in 2s & 5s',
      detail: 'Shade 2s and 5s patterns on the 0–50 number chart; mental bonds to 15.',
      tag: 'DBE p. 17–18',
    },
    {
      title: 'SA Coins: 10c, 20c, 50c',
      detail: 'Sort and compare cent coins using classroom play-money trays.',
      tag: 'DBE p. 19',
    },
    {
      title: 'SA Coins: R1, R2, R5',
      detail: 'Combine Rand coins to make totals up to R15 in tuck-shop word problems.',
      tag: 'DBE p. 20–21',
    },
    {
      title: 'Problem Solving & Mental Check',
      detail: 'Mixed 2s/5s skip counting race and practical coin change station.',
      tag: 'SBA Informal',
    },
  ],
  lifeSkills: [
    {
      title: 'Everyone is Special',
      detail: 'Morning Ring discussion on unique talents, families, and classroom kindness.',
      tag: 'DBE p. 14',
    },
    {
      title: 'Healthy Habits & Hygiene',
      detail: 'Sequence daily hand-washing, tooth-brushing, and clean water habits.',
      tag: 'DBE p. 15–16',
    },
    {
      title: 'Creative Arts: Self-Portraits',
      detail: 'Crayon and recycled paper self-portrait collage celebrating individuality.',
      tag: 'Visual Arts',
    },
    {
      title: 'Physical Education',
      detail: 'Locomotor balance beams, hoop jumps, and cooperative beanbag relays.',
      tag: 'PE Outdoor',
    },
    {
      title: 'Theme Reflection & Checklist',
      detail: 'Share self-portraits on display wall and complete healthy habits checklist.',
      tag: 'DBE p. 17',
    },
  ],
};

const SUBJECT_ORDER: SubjectKey[] = ['homeLanguage', 'fal', 'mathematics', 'lifeSkills'];

export function CapsPlanner() {
  const [capsPlan, setCapsPlan] = useState<CapsWeekPlan | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [context, setContext] = useState<ClassContext | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      dataProvider.getCapsWeekPlan(),
      dataProvider.getDashboardSummary(),
      dataProvider.getClassContext(),
    ]).then(([plan, dashSummary, classCtx]) => {
      if (!active) return;
      setCapsPlan(plan);
      setSummary(dashSummary);
      setContext(classCtx);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading || !capsPlan || !summary || !context) {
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
          <h1 className="page-title">CAPS &amp; ATP Weekly Planner</h1>
          <p className="page-subtitle">
            Grade {capsPlan.grade}
            {capsPlan.className} • Term {capsPlan.term} Week {capsPlan.week} ({capsPlan.dateRange})
            • Theme: <strong>{capsPlan.lifeSkillsTheme}</strong>
          </p>
        </div>
        <span className="status-pill status-pill--on-track">
          <CheckCircle2 size={14} /> ATP Pacing On Track
        </span>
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
                <CalendarRange size={17} className="accent-primary" /> Term {capsPlan.term} Week{' '}
                {capsPlan.week} ATP Coverage
              </h2>
              <p className="page-subtitle">
                Foundation Phase CAPS outcomes completed across all 4 learning areas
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
                {context.teacherName} • Grade {context.grade}
                {context.className}
              </span>
            </div>
            <div className="hod-metric-row">
              <span className="hod-metric-label">CAPS Weekly Allocation</span>
              <span className="hod-metric-value">{totalHours} hrs (HL 8 • M 7 • LS 6 • FAL 3)</span>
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
                const cells = WEEKLY_SCHEDULE[subjectKey];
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
    </div>
  );
}
