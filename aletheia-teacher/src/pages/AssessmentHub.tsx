import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Copy,
  Download,
  FilePlus2,
  FileSpreadsheet,
  Sparkles,
  Table2,
  Tag,
  Upload,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_CEMIS_MAPPING,
  buildCemisAttendanceCsv,
  buildCemisMarksCsv,
  downloadCsvFile,
  parseCemisTemplateHeaders,
  validateCemisReadiness,
  type CemisColumnMapping,
  type CemisConfig,
} from '../services/cemisService';
import { useI18n } from '../i18n/LanguageContext';
import { dataProvider, WORKSPACE_CHANGE_EVENT } from '../services/dataProvider';
import { exportTermModerationPack } from '../services/officeGenerator';
import type {
  AbilityGroup,
  CapsRating,
  FoundationGrade,
  Learner,
  SiasDraft,
  SiasNote,
  SubjectKey,
} from '../types/teacher';
import '../styles/pages.css';
import '../styles/studio-assessment.css';

type AssessmentTab = 'marks' | 'cemis';
type MarksViewMode = 'table' | 'clipboard';

interface AssessmentHubProps {
  onCreateSiasDraft?: (draft: SiasDraft) => void;
}

const CAPS_LEVELS: Record<
  CapsRating,
  { label: string; percent: string; tier: 'high' | 'mid' | 'moderate' | 'support' }
> = {
  7: { label: 'Outstanding', percent: '80–100%', tier: 'high' },
  6: { label: 'Meritorious', percent: '70–79%', tier: 'high' },
  5: { label: 'Substantial', percent: '60–69%', tier: 'mid' },
  4: { label: 'Adequate', percent: '50–59%', tier: 'mid' },
  3: { label: 'Moderate', percent: '40–49%', tier: 'moderate' },
  2: { label: 'Elementary', percent: '30–39%', tier: 'support' },
  1: { label: 'Not Achieved', percent: '0–29%', tier: 'support' },
};

const RATING_OPTIONS_DESC: CapsRating[] = [7, 6, 5, 4, 3, 2, 1];
const RATING_OPTIONS_ASC: CapsRating[] = [1, 2, 3, 4, 5, 6, 7];

const SUBJECT_COLUMNS: { key: SubjectKey; shortLabel: string; fullLabel: string }[] = [
  { key: 'homeLanguage', shortLabel: 'Home Lang', fullLabel: 'Home Language' },
  { key: 'fal', shortLabel: 'FAL', fullLabel: 'First Additional Language' },
  { key: 'mathematics', shortLabel: 'Maths', fullLabel: 'Mathematics' },
  { key: 'lifeSkills', shortLabel: 'Life Skills', fullLabel: 'Life Skills' },
];

const GUIDED_READER_LEVELS = [
  '',
  'Pre-Reader (Emergent)',
  'Level 1 (Pink)',
  'Level 2 (Red)',
  'Level 3 (Yellow)',
  'Level 4 (Blue)',
  'Level 5 (Green)',
  'Level 6 (Orange)',
  'Level 7 (Turquoise)',
  'Level 8 (Purple)',
  'Level 9 (Gold)',
  'Level 10+ (Independent)',
] as const;

const OBSERVATION_TAGS = [
  'Blending',
  'Fluency',
  'Sight Words',
  'Comprehension',
  'Number Sense',
  'Letter Formation',
  'Needs Concrete Apparatus',
  'Confident Reader',
] as const;

function buildConstructiveComment(learner: Learner, activeGrade: FoundationGrade): string {
  const { homeLanguage, fal, mathematics, lifeSkills } = learner.ratings;
  const avg = (homeLanguage + fal + mathematics + lifeSkills) / 4;

  const opening =
    avg >= 6
      ? `${learner.firstName} has made an outstanding start to Grade ${activeGrade}, consistently demonstrating confidence and curiosity across Foundation Phase activities.`
      : avg >= 4.5
        ? `${learner.firstName} is progressing steadily in Grade ${activeGrade} and participates positively during Morning Ring and group rotations.`
        : `${learner.firstName} shows growing effort in Grade ${activeGrade} and benefits warmly from structured small-group scaffolding.`;

  const literacyNote =
    homeLanguage >= 6
      ? `In Home Language (Level ${homeLanguage}), ${learner.firstName} decodes weekly phonics fluently and reads sight words independently.`
      : homeLanguage >= 4
        ? `In Home Language (Level ${homeLanguage}), ${learner.firstName} recognises weekly phonics patterns and is building fluency in Group Guided Reading.`
        : `In Home Language (Level ${homeLanguage}), daily practice with phonics flashcards and shared reading at home will strengthen decoding confidence.`;

  const mathsNote =
    mathematics >= 6
      ? `In Mathematics (Level ${mathematics}), ${learner.firstName} excels at mental maths, skip counting, and South African Rands and cents problems.`
      : mathematics >= 4
        ? `In Mathematics (Level ${mathematics}), ${learner.firstName} counts accurately within the Grade ${activeGrade} number range and is developing confidence with coins.`
        : `In Mathematics (Level ${mathematics}), hands-on counting with counters and everyday coin sorting will support stronger number sense.`;

  const closing =
    lifeSkills >= 5
      ? `Well done on thoughtful contributions during Life Skills (Level ${lifeSkills}). Keep up the great work!`
      : `With ongoing encouragement during Life Skills (Level ${lifeSkills}), ${learner.firstName} is well positioned to grow this term.`;

  return `${opening} ${literacyNote} ${mathsNote} ${closing}`;
}

function buildSna1Draft(
  learner: Learner,
  subject: SubjectKey,
  rating: CapsRating,
  grade: FoundationGrade,
  term: number,
): SiasDraft {
  const subjectMeta = SUBJECT_COLUMNS.find((s) => s.key === subject) ?? SUBJECT_COLUMNS[0];
  const levelMeta = CAPS_LEVELS[rating];
  const category: SiasNote['category'] =
    subject === 'mathematics'
      ? 'Numeracy'
      : subject === 'lifeSkills'
        ? 'Socio-Emotional'
        : 'Literacy';

  const readerPart = learner.readerLevel ? ` Current Guided Reader: ${learner.readerLevel}.` : '';
  const tagsPart =
    learner.observationTags && learner.observationTags.length > 0
      ? ` Classroom observations: ${learner.observationTags.join(', ')}.`
      : '';

  const summary = `Term ${term} Grade ${grade} ${subjectMeta.fullLabel}: achieved CAPS Level ${rating} (${levelMeta.label}, ${levelMeta.percent}).${readerPart}${tagsPart}`;

  const intervention =
    category === 'Numeracy'
      ? 'Provide concrete counters, a 0–100 number grid, and daily 10-minute small-group scaffolding during Maths Games station; review DBE Rainbow Workbook steps with parent support.'
      : category === 'Literacy'
        ? 'Seat near the front during Morning Ring, prioritise daily Reading Mat decodable practice with phonics flashcards, and send levelled home reader with parent guidance.'
        : 'Use structured peer-buddy routines, visual task cards, and positive reinforcement during Life Skills and classroom group rotations; schedule parent check-in.';

  return {
    learnerId: learner.id,
    stage: 'SNA1',
    category,
    summary,
    intervention,
    sourceSubject: subject,
    sourceRating: rating,
  };
}

function getLowestSubjectRating(learner: Learner): { subject: SubjectKey; rating: CapsRating } {
  let lowestSub: SubjectKey = 'homeLanguage';
  let lowestVal: CapsRating = learner.ratings.homeLanguage;
  for (const col of SUBJECT_COLUMNS) {
    if (learner.ratings[col.key] < lowestVal) {
      lowestVal = learner.ratings[col.key];
      lowestSub = col.key;
    }
  }
  return { subject: lowestSub, rating: lowestVal };
}

export function AssessmentHub({ onCreateSiasDraft }: AssessmentHubProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<AssessmentTab>('marks');
  const [viewMode, setViewMode] = useState<MarksViewMode>('table');
  const [clipboardSubject, setClipboardSubject] = useState<SubjectKey>('homeLanguage');
  const [bulkLevel, setBulkLevel] = useState<CapsRating>(5);
  const [bulkStatusMsg, setBulkStatusMsg] = useState<string>('');
  const [openTagLearnerId, setOpenTagLearnerId] = useState<string | null>(null);

  const [learners, setLearners] = useState<Learner[]>([]);
  const [groupFilter, setGroupFilter] = useState<AbilityGroup | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedComment, setCopiedComment] = useState(false);

  // CEMIS state
  const [cemisConfig, setCemisConfig] = useState<CemisConfig>({
    emisNumber: '',
    grade: 2,
    academicYear: 2026,
    term: 1,
  });
  const [templateHeaders, setTemplateHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<CemisColumnMapping>(DEFAULT_CEMIS_MAPPING);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [copiedCsv, setCopiedCsv] = useState(false);
  const [moderationBusy, setModerationBusy] = useState(false);
  const [moderationMsg, setModerationMsg] = useState('');

  const handleExportModerationPack = async () => {
    setModerationBusy(true);
    setModerationMsg('');
    try {
      const settings = await dataProvider.getSettings();
      const res = await exportTermModerationPack({ learners, settings });
      setModerationMsg(
        `Saved ${res.filename} (${res.usedGemini ? 'Gemini-assisted' : 'offline template'}).`,
      );
    } finally {
      setModerationBusy(false);
      window.setTimeout(() => setModerationMsg(''), 5000);
    }
  };

  const loadWorkspace = async () => {
    const [loadedLearners, settings] = await Promise.all([
      dataProvider.getLearners(),
      dataProvider.getSettings(),
    ]);
    setLearners(loadedLearners);
    setCemisConfig({
      emisNumber: settings.emisNumber,
      grade: settings.grade,
      academicYear: settings.academicYear,
      term: settings.term,
    });
    if (loadedLearners.length > 0 && !selectedId) {
      setSelectedId(loadedLearners[0].id);
    }
  };

  useEffect(() => {
    void loadWorkspace();
    const handler = () => void loadWorkspace();
    window.addEventListener(WORKSPACE_CHANGE_EVENT, handler);
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, handler);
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
          learner.anonymizedCode.toLowerCase().includes(q) ||
          (learner.cemisNumber ?? '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [learners, groupFilter, searchQuery]);

  const supportFlagCount = useMemo(() => {
    if (viewMode === 'clipboard') {
      return filteredLearners.filter((l) => l.ratings[clipboardSubject] <= 3).length;
    }
    return filteredLearners.filter((l) => getLowestSubjectRating(l).rating <= 3).length;
  }, [clipboardSubject, filteredLearners, viewMode]);

  const selectedLearner = useMemo(
    () => learners.find((l) => l.id === selectedId) ?? filteredLearners[0] ?? null,
    [learners, selectedId, filteredLearners],
  );

  const generatedComment = useMemo(
    () => (selectedLearner ? buildConstructiveComment(selectedLearner, cemisConfig.grade) : ''),
    [selectedLearner, cemisConfig.grade],
  );

  const validationItems = useMemo(
    () => validateCemisReadiness(learners, cemisConfig),
    [learners, cemisConfig],
  );

  const marksCsv = useMemo(
    () => buildCemisMarksCsv(learners, cemisConfig, mapping),
    [learners, cemisConfig, mapping],
  );

  const handleRatingChange = async (
    learnerId: string,
    subject: SubjectKey,
    rating: CapsRating,
  ) => {
    const updated = await dataProvider.updateLearnerRating(learnerId, subject, rating);
    setLearners((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  };

  const handleApplyLevelToAll = async () => {
    if (filteredLearners.length === 0) return;
    const targetIds = filteredLearners.map((l) => l.id);
    const updatedAll = await dataProvider.bulkUpdateLearnerRatings(
      targetIds,
      clipboardSubject,
      bulkLevel,
    );
    setLearners(updatedAll);
    const subjLabel =
      SUBJECT_COLUMNS.find((s) => s.key === clipboardSubject)?.shortLabel ?? clipboardSubject;
    setBulkStatusMsg(
      `Applied Level ${bulkLevel} (${CAPS_LEVELS[bulkLevel].label}) to ${targetIds.length} learner${
        targetIds.length === 1 ? '' : 's'
      } in ${subjLabel}. Tap exceptions below.`,
    );
    window.setTimeout(() => setBulkStatusMsg(''), 3500);
  };

  const handleReaderLevelChange = async (learnerId: string, readerLevel: string) => {
    const updated = await dataProvider.updateLearnerReadingLog(learnerId, { readerLevel });
    setLearners((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  };

  const handleToggleObservationTag = async (learner: Learner, tag: string) => {
    const current = learner.observationTags ?? [];
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    const updated = await dataProvider.updateLearnerReadingLog(learner.id, {
      observationTags: next,
    });
    setLearners((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  };

  const handleTriggerSna1 = (learner: Learner, subject: SubjectKey, rating: CapsRating) => {
    if (!onCreateSiasDraft) return;
    const draft = buildSna1Draft(learner, subject, rating, cemisConfig.grade, cemisConfig.term);
    onCreateSiasDraft(draft);
  };

  const handleTemplateUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const parsed = await parseCemisTemplateHeaders(file);
    setTemplateHeaders(parsed.headers);
    setMapping(parsed.suggestedMapping);
    event.target.value = '';
  };

  const handleCopyComment = async () => {
    if (!generatedComment) return;
    try {
      await navigator.clipboard.writeText(generatedComment);
    } catch {
      // ignore
    }
    setCopiedComment(true);
    window.setTimeout(() => setCopiedComment(false), 1800);
  };

  const handleCopyCsv = async () => {
    try {
      await navigator.clipboard.writeText(marksCsv);
    } catch {
      // ignore
    }
    setCopiedCsv(true);
    window.setTimeout(() => setCopiedCsv(false), 1800);
  };

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">{t('assessment.title')}</h1>
          <p className="page-subtitle">
            Grade {cemisConfig.grade} • Term {cemisConfig.term} ({cemisConfig.academicYear}) •
            Official DBE 1–7 rating scale &amp; Western Cape CEMIS exports.
          </p>
        </div>

        <div className="studio-mode-tabs" role="tablist" aria-label="Assessment Hub tabs">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'marks'}
            className={`studio-mode-tab ${activeTab === 'marks' ? 'studio-mode-tab--active' : ''}`.trim()}
            onClick={() => setActiveTab('marks')}
          >
            <ClipboardCheck size={15} /> 7-Point CAPS Marks
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'cemis'}
            className={`studio-mode-tab ${activeTab === 'cemis' ? 'studio-mode-tab--active' : ''}`.trim()}
            onClick={() => setActiveTab('cemis')}
          >
            <FileSpreadsheet size={15} /> Western Cape CEMIS
          </button>
        </div>
      </div>

      {activeTab === 'marks' ? (
        <>
          <div className="caps-legend-bar" aria-label="CAPS 1 to 7 achievement level legend">
            <span className="caps-legend-title">CAPS Scale:</span>
            <span className="caps-badge caps-badge--high">7 Outstanding</span>
            <span className="caps-badge caps-badge--high">6 Meritorious</span>
            <span className="caps-badge caps-badge--mid">5 Substantial</span>
            <span className="caps-badge caps-badge--mid">4 Adequate</span>
            <span className="caps-badge caps-badge--moderate">3 Moderate</span>
            <span className="caps-badge caps-badge--support">2 Elementary</span>
            <span className="caps-badge caps-badge--support">1 Not Achieved</span>
          </div>

          <div className="assessment-toolbar">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
              <div className="studio-mode-tabs" role="tablist" aria-label="Marks entry mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'table'}
                  className={`studio-mode-tab ${viewMode === 'table' ? 'studio-mode-tab--active' : ''}`.trim()}
                  onClick={() => setViewMode('table')}
                >
                  <Table2 size={14} /> Mark Grid
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'clipboard'}
                  className={`studio-mode-tab ${viewMode === 'clipboard' ? 'studio-mode-tab--active' : ''}`.trim()}
                  onClick={() => setViewMode('clipboard')}
                >
                  <ClipboardList size={14} /> Clipboard Mode
                </button>
              </div>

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
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="action-btn"
                onClick={() => void handleExportModerationPack()}
                disabled={moderationBusy}
                title="HOD / Subject Advisor bundle: pacing checklist, 1–7 summary, diagnostic analysis"
              >
                <Download size={14} />{' '}
                {moderationBusy ? 'Building…' : 'Export Term Moderation Pack (.docx)'}
              </button>
              {moderationMsg && (
                <span className="status-pill status-pill--on-track">{moderationMsg}</span>
              )}
              {supportFlagCount > 0 && (
                <span className="support-flag-pill" title="Learners scoring Level 1, 2, or 3">
                  <AlertTriangle size={13} /> {supportFlagCount} Need Support (L1–L3)
                </span>
              )}
              <input
                type="search"
                className="theme-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search learner or CEMIS No…"
                aria-label="Search learner"
              />
            </div>
          </div>

          {viewMode === 'clipboard' ? (
            /* Quick-Tap 1-7 Clipboard Assessment & Reading Log */
            <section className="clipboard-card" aria-label="Quick-tap 1 to 7 clipboard assessment">
              <div className="clipboard-controls-bar">
                <div className="clipboard-subject-group">
                  <span className="control-label">Subject</span>
                  <div className="filter-tabs" role="tablist" aria-label="Select subject to assess">
                    {SUBJECT_COLUMNS.map((col) => (
                      <button
                        key={col.key}
                        type="button"
                        role="tab"
                        aria-selected={clipboardSubject === col.key}
                        className={`filter-tab-btn ${
                          clipboardSubject === col.key ? 'filter-tab-btn--active' : ''
                        }`.trim()}
                        onClick={() => setClipboardSubject(col.key)}
                      >
                        {col.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="clipboard-bulk-bar">
                  <span className="control-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Wand2 size={13} className="accent-primary" /> Apply Level to All, Edit Exceptions
                  </span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <select
                      className="control-select"
                      style={{ width: 'auto', minWidth: '175px' }}
                      aria-label="Bulk CAPS rating level"
                      value={bulkLevel}
                      onChange={(e) => setBulkLevel(Number(e.target.value) as CapsRating)}
                    >
                      {RATING_OPTIONS_DESC.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          Level {lvl} — {CAPS_LEVELS[lvl].label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="action-btn action-btn--primary"
                      disabled={filteredLearners.length === 0}
                      onClick={() => void handleApplyLevelToAll()}
                    >
                      Apply to All ({filteredLearners.length})
                    </button>
                  </div>
                </div>
              </div>

              {bulkStatusMsg && (
                <div className="clipboard-toast" role="status">
                  <CheckCircle2 size={15} className="accent-success" />
                  <span>{bulkStatusMsg}</span>
                </div>
              )}

              {filteredLearners.length === 0 ? (
                <div
                  className="inset-panel"
                  style={{ padding: '1.75rem', textAlign: 'center', color: 'var(--text-secondary)' }}
                >
                  No learners in class list yet. Add or import learners in{' '}
                  <strong>Class List</strong> to use Quick-Tap Clipboard Assessment.
                </div>
              ) : (
                <div className="clipboard-list">
                  {filteredLearners.map((learner) => {
                    const currentRating = learner.ratings[clipboardSubject];
                    const needsSupport = currentRating <= 3;
                    const isTagsOpen = openTagLearnerId === learner.id;
                    const activeTags = learner.observationTags ?? [];

                    return (
                      <article
                        key={learner.id}
                        className={`clipboard-row ${
                          needsSupport ? 'clipboard-row--support' : ''
                        } ${selectedLearner?.id === learner.id ? 'clipboard-row--selected' : ''}`.trim()}
                        onClick={() => {
                          setSelectedId(learner.id);
                          setCopiedComment(false);
                        }}
                      >
                        <div className="clipboard-row-main">
                          {/* Learner identity + Support Flag */}
                          <div className="clipboard-learner-info">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <strong className="clipboard-learner-name">
                                {learner.firstName} {learner.lastName}
                              </strong>
                              <span className="canva-tag">{learner.abilityGroup}</span>
                              {needsSupport && (
                                <span
                                  className="support-flag-pill"
                                  title={`CAPS Level ${currentRating} (${CAPS_LEVELS[currentRating].label}) — SIAS support recommended`}
                                >
                                  <AlertTriangle size={12} /> L{currentRating} Support
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                              {learner.cemisNumber || learner.anonymizedCode}
                              {learner.readerLevel ? ` • ${learner.readerLevel}` : ''}
                            </span>
                          </div>

                          {/* Quick-tap 1..7 CAPS buttons */}
                          <div
                            className="quick-tap-scale"
                            role="radiogroup"
                            aria-label={`Quick-tap CAPS level for ${learner.firstName} ${learner.lastName}`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {RATING_OPTIONS_ASC.map((lvl) => {
                              const active = currentRating === lvl;
                              const meta = CAPS_LEVELS[lvl];
                              return (
                                <button
                                  key={lvl}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  title={`Level ${lvl}: ${meta.label} (${meta.percent})`}
                                  className={`quick-tap-btn ${
                                    active ? `quick-tap-btn--active quick-tap-btn--${meta.tier}` : ''
                                  }`.trim()}
                                  onClick={() =>
                                    void handleRatingChange(learner.id, clipboardSubject, lvl)
                                  }
                                >
                                  {lvl}
                                </button>
                              );
                            })}
                          </div>

                          {/* Guided Reader Level + Tags + 1-click SNA 1 */}
                          <div
                            className="clipboard-row-actions"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="reader-level-wrap">
                              <BookOpen size={13} className="accent-primary" aria-hidden="true" />
                              <select
                                className="rating-select reader-level-select"
                                aria-label={`Guided reader level for ${learner.firstName} ${learner.lastName}`}
                                value={learner.readerLevel ?? ''}
                                onChange={(e) =>
                                  void handleReaderLevelChange(learner.id, e.target.value)
                                }
                              >
                                {GUIDED_READER_LEVELS.map((lvl) => (
                                  <option key={lvl || 'unset'} value={lvl}>
                                    {lvl || 'Reader Level…'}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <button
                              type="button"
                              className={`action-btn clipboard-compact-btn ${
                                isTagsOpen ? 'action-btn--primary' : ''
                              }`.trim()}
                              onClick={() =>
                                setOpenTagLearnerId(isTagsOpen ? null : learner.id)
                              }
                            >
                              <Tag size={13} />
                              {activeTags.length > 0 ? `Tags (${activeTags.length})` : 'Tags'}
                            </button>

                            {needsSupport && onCreateSiasDraft && (
                              <button
                                type="button"
                                className="action-btn sna-trigger-btn"
                                onClick={() =>
                                  handleTriggerSna1(learner, clipboardSubject, currentRating)
                                }
                              >
                                <FilePlus2 size={13} /> Create SNA 1 Note
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Active observation tags preview when closed, or full picker when open */}
                        {!isTagsOpen && activeTags.length > 0 && (
                          <div className="clipboard-tag-strip">
                            {activeTags.map((tag) => (
                              <span key={tag} className="obs-tag-pill">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {isTagsOpen && (
                          <div
                            className="clipboard-tag-drawer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="control-label">Quick Observation Tags:</span>
                            <div className="toggle-pill-row">
                              {OBSERVATION_TAGS.map((tag) => {
                                const selected = activeTags.includes(tag);
                                return (
                                  <button
                                    key={tag}
                                    type="button"
                                    className={`toggle-pill-btn ${
                                      selected ? 'toggle-pill-btn--active' : ''
                                    }`.trim()}
                                    onClick={() => void handleToggleObservationTag(learner, tag)}
                                  >
                                    {selected ? '✓ ' : '+ '}
                                    {tag}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            /* Classic 7-Point CAPS Mark Grid */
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
                      <th>Average / Support</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLearners.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}
                        >
                          No learners in class list yet. Add or import learners in{' '}
                          <strong>Class List</strong> to capture 1–7 CAPS marks.
                        </td>
                      </tr>
                    ) : (
                      filteredLearners.map((learner) => {
                        const isSelected = selectedLearner?.id === learner.id;
                        const avg =
                          (learner.ratings.homeLanguage +
                            learner.ratings.fal +
                            learner.ratings.mathematics +
                            learner.ratings.lifeSkills) /
                          4;
                        const rounded = Math.min(7, Math.max(1, Math.round(avg))) as CapsRating;
                        const avgTier = CAPS_LEVELS[rounded].tier;
                        const lowest = getLowestSubjectRating(learner);
                        const needsSupport = lowest.rating <= 3;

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
                                {learner.cemisNumber || learner.anonymizedCode}
                              </span>
                            </td>
                            <td>{learner.abilityGroup}</td>
                            {SUBJECT_COLUMNS.map((col) => {
                              const val = learner.ratings[col.key];
                              const meta = CAPS_LEVELS[val];
                              return (
                                <td key={col.key} onClick={(e) => e.stopPropagation()}>
                                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                    <span
                                      className={`caps-badge caps-badge--${meta.tier}`}
                                      title={`Level ${val}: ${meta.label} (${meta.percent})`}
                                    >
                                      {val}
                                    </span>
                                    <select
                                      className="rating-select"
                                      aria-label={`${learner.firstName} ${col.shortLabel} CAPS level`}
                                      value={val}
                                      onChange={(e) =>
                                        void handleRatingChange(
                                          learner.id,
                                          col.key,
                                          Number(e.target.value) as CapsRating,
                                        )
                                      }
                                    >
                                      {RATING_OPTIONS_DESC.map((opt) => (
                                        <option key={opt} value={opt}>
                                          L{opt}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </td>
                              );
                            })}
                            <td onClick={(e) => e.stopPropagation()}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                <span className={`caps-badge caps-badge--${avgTier}`}>
                                  {avg.toFixed(1)} • {CAPS_LEVELS[rounded].label}
                                </span>
                                {needsSupport && onCreateSiasDraft && (
                                  <button
                                    type="button"
                                    className="action-btn sna-trigger-btn"
                                    title={`Lowest mark: Level ${lowest.rating} — open pre-filled SNA 1 draft`}
                                    onClick={() =>
                                      handleTriggerSna1(learner, lowest.subject, lowest.rating)
                                    }
                                  >
                                    <FilePlus2 size={12} /> SNA 1
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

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
                    Report Comment Draft — {selectedLearner.firstName} {selectedLearner.lastName}
                  </h2>
                  <p className="page-subtitle">
                    Auto-generated from live 1–7 CAPS ratings • POPIA code:{' '}
                    {selectedLearner.anonymizedCode}
                    {selectedLearner.readerLevel ? ` • Reader: ${selectedLearner.readerLevel}` : ''}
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
        </>
      ) : (
        /* Western Cape CEMIS Tab */
        <div className="page-stack">
          <div className="planner-top-grid">
            {/* CEMIS Configuration & Template Mapping */}
            <section className="planner-card">
              <h2 style={{ margin: 0, fontSize: '1rem' }}>Western Cape CEMIS Export Setup</h2>

              <div className="wizard-form-grid">
                <div className="control-group">
                  <label htmlFor="cemis-emis" className="control-label">
                    School EMIS Number
                  </label>
                  <input
                    id="cemis-emis"
                    type="text"
                    className="theme-input"
                    value={cemisConfig.emisNumber}
                    onChange={(e) => {
                      const emisNumber = e.target.value;
                      setCemisConfig({ ...cemisConfig, emisNumber });
                      void dataProvider.updateSettings({ emisNumber });
                    }}
                    placeholder="e.g., 010412345"
                  />
                </div>
                <div className="control-group">
                  <label htmlFor="cemis-year" className="control-label">
                    Academic Year
                  </label>
                  <input
                    id="cemis-year"
                    type="number"
                    className="theme-input"
                    value={cemisConfig.academicYear}
                    onChange={(e) =>
                      setCemisConfig({
                        ...cemisConfig,
                        academicYear: Number(e.target.value) || 2026,
                      })
                    }
                  />
                </div>
                <div className="control-group">
                  <label htmlFor="cemis-grade" className="control-label">
                    Grade (1–3)
                  </label>
                  <select
                    id="cemis-grade"
                    className="control-select"
                    value={cemisConfig.grade}
                    onChange={(e) =>
                      setCemisConfig({
                        ...cemisConfig,
                        grade: Number(e.target.value) as FoundationGrade,
                      })
                    }
                  >
                    <option value={1}>Grade 1</option>
                    <option value={2}>Grade 2</option>
                    <option value={3}>Grade 3</option>
                  </select>
                </div>
                <div className="control-group">
                  <label htmlFor="cemis-term" className="control-label">
                    Term (1–4)
                  </label>
                  <select
                    id="cemis-term"
                    className="control-select"
                    value={cemisConfig.term}
                    onChange={(e) =>
                      setCemisConfig({
                        ...cemisConfig,
                        term: Number(e.target.value) as 1 | 2 | 3 | 4,
                      })
                    }
                  >
                    <option value={1}>Term 1</option>
                    <option value={2}>Term 2</option>
                    <option value={3}>Term 3</option>
                    <option value={4}>Term 4</option>
                  </select>
                </div>
              </div>

              <div
                className="inset-panel"
                style={{ padding: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
              >
                <span
                  className="control-label"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <Upload size={14} className="accent-primary" /> Upload School CEMIS R&amp;R /
                  Attendance Template (.csv / .xlsx)
                </span>
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleTemplateUpload}
                  style={{ fontSize: '0.8rem' }}
                />
                {templateHeaders.length > 0 && (
                  <div className="canva-tag-row">
                    {templateHeaders.slice(0, 8).map((h) => (
                      <span key={h} className="canva-tag">
                        {h}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                <button
                  type="button"
                  className="action-btn action-btn--primary"
                  disabled={learners.length === 0}
                  onClick={() =>
                    downloadCsvFile(
                      `CEMIS_Attendance_G${cemisConfig.grade}_T${cemisConfig.term}_${cemisConfig.academicYear}.csv`,
                      buildCemisAttendanceCsv(learners, cemisConfig),
                    )
                  }
                >
                  <Download size={14} /> Export CEMIS Attendance CSV
                </button>
                <button
                  type="button"
                  className="action-btn action-btn--primary"
                  disabled={learners.length === 0}
                  onClick={() =>
                    downloadCsvFile(
                      `CEMIS_RR_Marks_G${cemisConfig.grade}_T${cemisConfig.term}_${cemisConfig.academicYear}.csv`,
                      marksCsv,
                    )
                  }
                >
                  <Download size={14} /> Export Mapped CEMIS R&amp;R Marks (.csv)
                </button>
                <button
                  type="button"
                  className="action-btn"
                  disabled={learners.length === 0}
                  onClick={() => {
                    const rows = learners.map((l) => ({
                      EMIS: cemisConfig.emisNumber || '',
                      CEMIS_No: l.cemisNumber || l.anonymizedCode,
                      Surname: l.lastName,
                      FirstName: l.firstName,
                      Grade: cemisConfig.grade,
                      Term: cemisConfig.term,
                      HomeLanguage_L1_7: l.ratings.homeLanguage,
                      FAL_L1_7: l.ratings.fal,
                      Mathematics_L1_7: l.ratings.mathematics,
                      LifeSkills_L1_7: l.ratings.lifeSkills,
                      DaysPresent: l.attendance.termDaysPresent,
                      DaysAbsent: l.attendance.termDaysAbsent,
                      ReaderLevel: l.readerLevel || '',
                    }));
                    const ws = XLSX.utils.json_to_sheet(rows);
                    const wb = XLSX.utils.book_new();
                    XLSX.utils.book_append_sheet(wb, ws, `Grade${cemisConfig.grade}_T${cemisConfig.term}`);
                    XLSX.writeFile(
                      wb,
                      `WCED_CEMIS_Markbook_G${cemisConfig.grade}_T${cemisConfig.term}_${cemisConfig.academicYear}.xlsx`,
                    );
                  }}
                >
                  <FileSpreadsheet size={14} /> Export CEMIS Markbook (.xlsx)
                </button>
                <button
                  type="button"
                  className="action-btn"
                  disabled={learners.length === 0}
                  onClick={() => setExportModalOpen(true)}
                >
                  <FileSpreadsheet size={14} /> Preview CSV Rows
                </button>
              </div>
            </section>

            {/* Pre-Export Readiness Validator */}
            <section className="planner-card" aria-label="Pre-Export Readiness Validator">
              <h2 style={{ margin: 0, fontSize: '1rem' }}>Pre-Export Readiness Validator</h2>
              <p className="page-subtitle" style={{ margin: 0 }}>
                Verifies EMIS number, learner CEMIS IDs, captured 1–7 term marks, and grade
                alignment before export.
              </p>

              <div className="hod-summary-list">
                {validationItems.map((item) => (
                  <div
                    key={item.id}
                    className="sias-note-item"
                    style={{
                      borderColor:
                        item.status === 'pass'
                          ? 'var(--accent-success)'
                          : item.status === 'warning'
                            ? 'var(--accent-warm)'
                            : 'var(--accent-secondary)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
                      {item.status === 'pass' ? (
                        <CheckCircle2 size={15} className="accent-success" />
                      ) : item.status === 'warning' ? (
                        <AlertTriangle size={15} className="accent-warm" />
                      ) : (
                        <XCircle size={15} className="accent-secondary" />
                      )}
                      <span>{item.label}</span>
                    </div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {item.detail}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* CSV Preview Modal */}
      {exportModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setExportModalOpen(false)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '1rem' }}>
                  Western Cape CEMIS R&amp;R Export Preview
                </h2>
                <p className="page-subtitle" style={{ margin: 0 }}>
                  Grade {cemisConfig.grade} • Term {cemisConfig.term} • {learners.length} learners
                </p>
              </div>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setExportModalOpen(false)}
                aria-label="Close preview"
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <pre className="csv-preview-box">{marksCsv}</pre>
            </div>
            <div className="modal-footer">
              <button type="button" className="action-btn" onClick={handleCopyCsv}>
                {copiedCsv ? (
                  <>
                    <Check size={15} /> Copied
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
                onClick={() =>
                  downloadCsvFile(
                    `CEMIS_RR_Marks_G${cemisConfig.grade}_T${cemisConfig.term}_${cemisConfig.academicYear}.csv`,
                    marksCsv,
                  )
                }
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
