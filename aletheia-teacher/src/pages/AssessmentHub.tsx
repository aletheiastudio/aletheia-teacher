import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Sparkles,
  X,
} from 'lucide-react';
import { dataProvider } from '../services/dataProvider';
import type {
  AbilityGroup,
  CapsRating,
  Learner,
  SubjectKey,
} from '../types/teacher';
import '../styles/pages.css';
import '../styles/studio-assessment.css';

const CAPS_LEVELS: Record<CapsRating, { label: string; tier: 'high' | 'mid' | 'moderate' | 'support' }> = {
  7: { label: 'Outstanding', tier: 'high' },
  6: { label: 'Meritorious', tier: 'high' },
  5: { label: 'Substantial', tier: 'mid' },
  4: { label: 'Adequate', tier: 'mid' },
  3: { label: 'Moderate', tier: 'moderate' },
  2: { label: 'Elementary', tier: 'support' },
  1: { label: 'Not Achieved', tier: 'support' },
};

const RATING_OPTIONS: CapsRating[] = [7, 6, 5, 4, 3, 2, 1];

const SUBJECT_COLUMNS: { key: SubjectKey; shortLabel: string }[] = [
  { key: 'homeLanguage', shortLabel: 'Home Lang' },
  { key: 'fal', shortLabel: 'FAL' },
  { key: 'mathematics', shortLabel: 'Maths' },
  { key: 'lifeSkills', shortLabel: 'Life Skills' },
];

function buildConstructiveComment(learner: Learner): string {
  const { homeLanguage, fal, mathematics, lifeSkills } = learner.ratings;
  const avg = (homeLanguage + fal + mathematics + lifeSkills) / 4;

  const opening =
    avg >= 6
      ? `${learner.firstName} has made an outstanding start to Grade 2 Term 1, consistently demonstrating confidence and curiosity across Foundation Phase activities.`
      : avg >= 4.5
        ? `${learner.firstName} is progressing steadily in Grade 2 Term 1 and participates positively during Morning Ring and group rotations.`
        : `${learner.firstName} shows growing effort in Grade 2 Term 1 and benefits warmly from structured small-group scaffolding.`;

  const literacyNote =
    homeLanguage >= 6
      ? `In Home Language (Level ${homeLanguage}), ${learner.firstName} blends sh- and -sh digraphs fluently and reads sight words independently.`
      : homeLanguage >= 4
        ? `In Home Language (Level ${homeLanguage}), ${learner.firstName} recognises weekly sh- phonics patterns and is building fluency in Group Guided Reading.`
        : `In Home Language (Level ${homeLanguage}), continued daily practice with sh- phonics flashcards and shared reading at home will strengthen decoding confidence.`;

  const mathsNote =
    mathematics >= 6
      ? `In Mathematics (Level ${mathematics}), ${learner.firstName} excels at skip counting in 2s and 5s up to 50 and solves South African Rands and cents problems accurately.`
      : mathematics >= 4
        ? `In Mathematics (Level ${mathematics}), ${learner.firstName} counts accurately within 0–50 and is developing confidence combining R1, R2, and R5 coins.`
        : `In Mathematics (Level ${mathematics}), hands-on counting with counters (0–50) and everyday coin sorting will support stronger number sense.`;

  const closing =
    lifeSkills >= 5
      ? `Well done on thoughtful contributions during our "Everyone is Special" Life Skills theme (Level ${lifeSkills}). Keep up the great work!`
      : `With ongoing encouragement during Life Skills (Level ${lifeSkills}) and classroom routines, ${learner.firstName} is well positioned to grow in Term 1.`;

  return `${opening} ${literacyNote} ${mathsNote} ${closing}`;
}

function buildSasamsCsv(learners: Learner[]): string {
  const header =
    'LearnerCode,LastName,FirstName,Grade,Class,AbilityGroup,HL_Level,FAL_Level,Maths_Level,LifeSkills_Level,DaysPresent,DaysAbsent,SIAS_Stage';
  const rows = learners.map((l) =>
    [
      l.anonymizedCode,
      l.lastName,
      l.firstName,
      l.grade,
      l.className,
      l.abilityGroup,
      l.ratings.homeLanguage,
      l.ratings.fal,
      l.ratings.mathematics,
      l.ratings.lifeSkills,
      l.attendance.termDaysPresent,
      l.attendance.termDaysAbsent,
      l.siasStage,
    ].join(','),
  );
  return [header, ...rows].join('\n');
}

export function AssessmentHub() {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [groupFilter, setGroupFilter] = useState<AbilityGroup | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedComment, setCopiedComment] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [copiedCsv, setCopiedCsv] = useState(false);

  useEffect(() => {
    let active = true;
    dataProvider.getLearners().then((data) => {
      if (!active) return;
      setLearners(data);
      if (data.length > 0) {
        setSelectedId(data[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredLearners = useMemo(() => {
    return learners.filter((learner) => {
      if (groupFilter !== 'All' && learner.abilityGroup !== groupFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const match =
          `${learner.firstName} ${learner.lastName}`.toLowerCase().includes(q) ||
          learner.anonymizedCode.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [learners, groupFilter, searchQuery]);

  const selectedLearner = useMemo(
    () => learners.find((l) => l.id === selectedId) ?? filteredLearners[0] ?? null,
    [learners, selectedId, filteredLearners],
  );

  const generatedComment = useMemo(
    () => (selectedLearner ? buildConstructiveComment(selectedLearner) : ''),
    [selectedLearner],
  );

  const csvContent = useMemo(() => buildSasamsCsv(learners), [learners]);

  const handleRatingChange = async (
    learnerId: string,
    subject: SubjectKey,
    rating: CapsRating,
  ) => {
    const updated = await dataProvider.updateLearnerRating(learnerId, subject, rating);
    setLearners((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  };

  const handleCopyComment = async () => {
    if (!generatedComment) return;
    try {
      await navigator.clipboard.writeText(generatedComment);
    } catch {
      // Fallback ignored in restricted contexts
    }
    setCopiedComment(true);
    window.setTimeout(() => setCopiedComment(false), 1800);
  };

  const handleCopyCsv = async () => {
    try {
      await navigator.clipboard.writeText(csvContent);
    } catch {
      // Fallback ignored
    }
    setCopiedCsv(true);
    window.setTimeout(() => setCopiedCsv(false), 1800);
  };

  const handleDownloadCsv = () => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Grade2B_Term1_Week4_SASAMS_CEMIS.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">7-Point CAPS Assessment Hub</h1>
          <p className="page-subtitle">
            Official South African DBE Foundation Phase 1–7 rating scale • Grade 2B Term 1 Week 4
          </p>
        </div>

        <button
          type="button"
          className="action-btn action-btn--primary"
          onClick={() => setExportModalOpen(true)}
        >
          <FileSpreadsheet size={16} /> Preview SA-SAMS / CEMIS Export
        </button>
      </div>

      {/* CAPS 1–7 Legend */}
      <div className="caps-legend-bar" aria-label="CAPS 1 to 7 achievement level legend">
        <span className="caps-legend-title">CAPS Scale:</span>
        <span className="caps-badge caps-badge--high">7 Outstanding (80–100%)</span>
        <span className="caps-badge caps-badge--high">6 Meritorious (70–79%)</span>
        <span className="caps-badge caps-badge--mid">5 Substantial (60–69%)</span>
        <span className="caps-badge caps-badge--mid">4 Adequate (50–59%)</span>
        <span className="caps-badge caps-badge--moderate">3 Moderate (40–49%)</span>
        <span className="caps-badge caps-badge--support">2 Elementary (30–39%)</span>
        <span className="caps-badge caps-badge--support">1 Not Achieved (0–29%)</span>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="assessment-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Filter marks by ability group">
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
              {group}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="theme-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search learner name or code…"
          aria-label="Search learner"
        />
      </div>

      {/* Learner Mark Grid */}
      <section className="mark-grid-card" aria-label="Learner 7-point CAPS mark grid">
        <div className="mark-grid-scroll">
          <table className="mark-table">
            <thead>
              <tr>
                <th>Learner</th>
                <th>Group</th>
                {SUBJECT_COLUMNS.map((col) => (
                  <th key={col.key}>{col.shortLabel}</th>
                ))}
                <th>Average</th>
              </tr>
            </thead>
            <tbody>
              {filteredLearners.map((learner) => {
                const isSelected = selectedLearner?.id === learner.id;
                const avg =
                  (learner.ratings.homeLanguage +
                    learner.ratings.fal +
                    learner.ratings.mathematics +
                    learner.ratings.lifeSkills) /
                  4;
                const rounded = Math.min(7, Math.max(1, Math.round(avg))) as CapsRating;
                const avgTier = CAPS_LEVELS[rounded].tier;

                return (
                  <tr
                    key={learner.id}
                    className={isSelected ? 'mark-row--selected' : ''}
                    onClick={() => {
                      setSelectedId(learner.id);
                      setCopiedComment(false);
                    }}
                  >
                    <td>
                      <strong style={{ display: 'block' }}>
                        {learner.firstName} {learner.lastName}
                      </strong>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                        {learner.anonymizedCode}
                      </span>
                    </td>
                    <td>{learner.abilityGroup}</td>
                    {SUBJECT_COLUMNS.map((col) => {
                      const val = learner.ratings[col.key];
                      const meta = CAPS_LEVELS[val];
                      return (
                        <td
                          key={col.key}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                            <span className={`caps-badge caps-badge--${meta.tier}`}>{val}</span>
                            <select
                              className="rating-select"
                              aria-label={`${learner.firstName} ${col.shortLabel} CAPS level`}
                              value={val}
                              onChange={(e) =>
                                handleRatingChange(
                                  learner.id,
                                  col.key,
                                  Number(e.target.value) as CapsRating,
                                )
                              }
                            >
                              {RATING_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  L{opt}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>
                      );
                    })}
                    <td>
                      <span className={`caps-badge caps-badge--${avgTier}`}>
                        {avg.toFixed(1)} • {CAPS_LEVELS[rounded].label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Learner Detail & Auto-Generated Comment Card */}
      {selectedLearner && (
        <section className="detail-comment-card" aria-label="Auto-generated report comment">
          <div className="detail-comment-header">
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
                <Sparkles size={16} className="accent-secondary" />
                Report Comment Draft — {selectedLearner.firstName} {selectedLearner.lastName} (
                {selectedLearner.abilityGroup})
              </h2>
              <p className="page-subtitle">
                Auto-generated from live 1–7 CAPS ratings • POPIA code:{' '}
                {selectedLearner.anonymizedCode}
              </p>
            </div>

            <button
              type="button"
              className="action-btn action-btn--primary"
              onClick={handleCopyComment}
            >
              {copiedComment ? (
                <>
                  <Check size={15} /> Copied!
                </>
              ) : (
                <>
                  <Copy size={15} /> Copy Comment
                </>
              )}
            </button>
          </div>

          <p className="detail-comment-box">{generatedComment}</p>
        </section>
      )}

      {/* SA-SAMS / CEMIS CSV Export Modal */}
      {exportModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sasams-export-title"
          onClick={() => setExportModalOpen(false)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 id="sasams-export-title" style={{ margin: 0, fontSize: '1rem' }}>
                  SA-SAMS / CEMIS Export Preview (CSV)
                </h2>
                <p className="page-subtitle">
                  Grade 2B • Term 1 Week 4 • {learners.length} learners formatted for DBE import
                </p>
              </div>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setExportModalOpen(false)}
                aria-label="Close export preview"
              >
                <X size={16} />
              </button>
            </div>

            <div className="modal-body">
              <pre className="csv-preview-box">{csvContent}</pre>
            </div>

            <div className="modal-footer">
              <button type="button" className="action-btn" onClick={handleCopyCsv}>
                {copiedCsv ? (
                  <>
                    <Check size={15} /> CSV Copied
                  </>
                ) : (
                  <>
                    <Copy size={15} /> Copy CSV
                  </>
                )}
              </button>
              <button
                type="button"
                className="action-btn action-btn--primary"
                onClick={handleDownloadCsv}
              >
                <Download size={15} /> Download .csv
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
