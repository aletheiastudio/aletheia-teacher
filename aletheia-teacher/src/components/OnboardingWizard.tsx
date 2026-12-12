import { useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  Cloud,
  FileUp,
  Laptop,
  Printer,
  Projector,
  ShieldCheck,
  Sparkles,
  Tablet,
  X,
} from 'lucide-react';
import { APP_VERSION_LABEL, dataProvider } from '../services/dataProvider';
import {
  ingestSchoolDocuments,
  type IngestedSchoolData,
  type UploadedDocEntry,
  type UploadSlotKey,
} from '../services/documentIngestion';
import {
  getStoredGeminiApiKey,
  setStoredGeminiApiKey,
} from '../services/geminiAssistant';
import type {
  ClassroomHardwareCheck,
  FoundationGrade,
  TeacherProfile,
} from '../types/teacher';
import '../styles/document-onboarding.css';

interface OnboardingWizardProps {
  isOpen: boolean;
  initialProfile?: TeacherProfile | null;
  canClose: boolean;
  onClose: () => void;
  onComplete: () => void;
}

const UPLOAD_SLOTS: {
  key: UploadSlotKey;
  title: string;
  accept: string;
  hint: string;
}[] = [
  {
    key: 'planning',
    title: 'Weekly Planning / CAPS ATP',
    accept: '.docx,.xlsx,.csv,.txt',
    hint: 'Drop .docx, .xlsx, or .txt pacing plans',
  },
  {
    key: 'marks',
    title: 'Mark Sheets / Report Templates',
    accept: '.xlsx,.csv,.docx',
    hint: 'Drop .xlsx or .csv 7-point mark sheets',
  },
  {
    key: 'worksheets',
    title: 'Worksheets & School Fonts (.ttf/.otf)',
    accept: '.docx,.txt,.ttf,.otf',
    hint: 'Drop sample worksheets or Foundation Phase fonts',
  },
  {
    key: 'sias',
    title: 'Blank SIAS Forms (SNA 1 / SNA 2)',
    accept: '.docx,.txt',
    hint: 'Blank templates only — POPIA Shield scrubs PII',
  },
];

export function OnboardingWizard({
  isOpen,
  initialProfile,
  canClose,
  onClose,
  onComplete,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1 state
  const [grade, setGrade] = useState<FoundationGrade>(initialProfile?.grade ?? 2);
  const [teacherName, setTeacherName] = useState(initialProfile?.teacherName ?? '');
  const [className, setClassName] = useState(initialProfile?.className ?? '');
  const [schoolName, setSchoolName] = useState(initialProfile?.schoolName ?? '');
  const [languageOfInstruction, setLanguageOfInstruction] = useState(
    initialProfile?.languageOfInstruction ?? 'English',
  );
  const [geminiApiKey, setGeminiApiKey] = useState(() => getStoredGeminiApiKey());
  const [popiaConfirmed, setPopiaConfirmed] = useState(initialProfile?.popiaConfirmed ?? true);
  const [driveConnected, setDriveConnected] = useState(initialProfile?.driveConnected ?? false);

  // Step 2 state
  const [uploads, setUploads] = useState<UploadedDocEntry[]>([]);
  const [hardware, setHardware] = useState<ClassroomHardwareCheck>(
    initialProfile?.hardware ?? {
      hasProjector: true,
      hasPrinter: true,
      hasOfflineLaptop: true,
      hasTablet: false,
    },
  );

  // Step 3 & 4 state
  const [ingesting, setIngesting] = useState(false);
  const [ingested, setIngested] = useState<IngestedSchoolData | null>(null);
  const [reviewTheme, setReviewTheme] = useState('');
  const [reviewPhonics, setReviewPhonics] = useState('');
  const [reviewSightWords, setReviewSightWords] = useState('');
  const [reviewGroups, setReviewGroups] = useState('Lions, Zebras, Springboks');
  const [reviewColumns, setReviewColumns] = useState('');
  const [mirrorToDrive, setMirrorToDrive] = useState(true);
  const [saving, setSaving] = useState(false);

  if (!isOpen) {
    return null;
  }

  const handleFileChange = (slot: UploadSlotKey, event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;
    const added: UploadedDocEntry[] = Array.from(fileList).map((file) => ({ slot, file }));
    setUploads((prev) => [...prev, ...added]);
    event.target.value = '';
  };

  const handleRunIngestion = async () => {
    setStep(3);
    setIngesting(true);
    setStoredGeminiApiKey(geminiApiKey);
    const learners = await dataProvider.getLearners();
    const result = await ingestSchoolDocuments(uploads, grade, learners);
    setIngested(result);
    setReviewTheme(result.capsTheme);
    setReviewPhonics(result.phonicsWords.join(', '));
    setReviewSightWords(result.sightWords.join(', '));
    setReviewGroups(result.abilityGroups.join(', '));
    setReviewColumns(result.assessmentColumns.join(', '));
    setIngesting(false);
  };

  const handleFinishSave = async () => {
    setSaving(true);
    setStoredGeminiApiKey(geminiApiKey);
    await dataProvider.applyOnboardingData({
      profile: {
        teacherName: teacherName.trim() || 'Foundation Phase Teacher',
        schoolName: schoolName.trim() || 'My Primary School',
        className: className.trim() || `${grade}A`,
        grade,
        languageOfInstruction,
        localPin: initialProfile?.localPin ?? '1234',
        popiaConfirmed,
        driveConnected,
        hardware,
      },
      capsTheme: reviewTheme,
      phonicsWords: reviewPhonics
        .split(',')
        .map((w) => w.trim())
        .filter(Boolean),
      sightWords: reviewSightWords
        .split(',')
        .map((w) => w.trim())
        .filter(Boolean),
      abilityGroups: reviewGroups
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean),
      assessmentColumns: reviewColumns
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      schoolFonts: ingested?.schoolFonts ?? [],
      mirrorTemplatesToDrive: driveConnected && mirrorToDrive,
    });
    setSaving(false);
    onComplete();
  };

  const step1Valid = Boolean(teacherName.trim() && popiaConfirmed);

  return (
    <div className="wizard-overlay" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
      <div className="wizard-panel">
        <div className="wizard-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <Sparkles size={18} className="accent-primary" />
            <div>
              <h2 id="onboarding-title" style={{ margin: 0, fontSize: '1.05rem' }}>
                Setup &amp; Upload School Docs — 4-Step Onboarding
              </h2>
              <p className="page-subtitle" style={{ margin: 0 }}>
                Configure your Foundation Phase classroom and let Gemini learn your CAPS templates.
              </p>
            </div>
            <span className="beta-version-badge">{APP_VERSION_LABEL}</span>
          </div>

          {canClose && (
            <button
              type="button"
              className="drawer-close-btn"
              onClick={onClose}
              aria-label="Close onboarding wizard"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Stepper */}
        <div className="wizard-stepper">
          {[
            { num: 1, label: '1. Class & POPIA' },
            { num: 2, label: '2. Upload Docs' },
            { num: 3, label: '3. Gemini Extract' },
            { num: 4, label: '4. Review & Save' },
          ].map((s) => (
            <div
              key={s.num}
              className={`wizard-step-pill ${
                step === s.num
                  ? 'wizard-step-pill--active'
                  : step > s.num
                    ? 'wizard-step-pill--done'
                    : ''
              }`.trim()}
            >
              {step > s.num ? <CheckCircle2 size={14} /> : null}
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="wizard-body">
          {step === 1 && (
            <>
              <div className="control-group">
                <span className="control-label">Select Foundation Phase Grade</span>
                <div className="toggle-pill-row">
                  {([1, 2, 3] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      className={`toggle-pill-btn ${
                        grade === g ? 'toggle-pill-btn--active' : ''
                      }`.trim()}
                      onClick={() => setGrade(g)}
                    >
                      Grade {g}
                    </button>
                  ))}
                </div>
              </div>

              <div className="wizard-form-grid">
                <div className="control-group">
                  <label htmlFor="ob-teacher-name" className="control-label">
                    Teacher Name *
                  </label>
                  <input
                    id="ob-teacher-name"
                    type="text"
                    className="theme-input"
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                    placeholder="e.g., Ms. N. Mokoena"
                  />
                </div>
                <div className="control-group">
                  <label htmlFor="ob-class-name" className="control-label">
                    Class Name
                  </label>
                  <input
                    id="ob-class-name"
                    type="text"
                    className="theme-input"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder={`e.g., ${grade}B`}
                  />
                </div>
                <div className="control-group">
                  <label htmlFor="ob-school-name" className="control-label">
                    School Name
                  </label>
                  <input
                    id="ob-school-name"
                    type="text"
                    className="theme-input"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="Enter your school name"
                  />
                </div>
                <div className="control-group">
                  <label htmlFor="ob-language" className="control-label">
                    Language of Instruction (LoLT)
                  </label>
                  <select
                    id="ob-language"
                    className="control-select"
                    value={languageOfInstruction}
                    onChange={(e) => setLanguageOfInstruction(e.target.value)}
                  >
                    <option value="English">English</option>
                    <option value="Afrikaans">Afrikaans</option>
                    <option value="isiZulu">isiZulu</option>
                    <option value="isiXhosa">isiXhosa</option>
                    <option value="Sesotho">Sesotho</option>
                    <option value="Setswana">Setswana</option>
                    <option value="Sepedi">Sepedi</option>
                  </select>
                </div>
              </div>

              <div className="control-group">
                <label htmlFor="ob-gemini-key" className="control-label">
                  Gemini API Key (Optional — stored locally on this device)
                </label>
                <input
                  id="ob-gemini-key"
                  type="password"
                  className="theme-input"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder="Paste AIza… key or leave blank for Offline CAPS Mode"
                />
              </div>

              <div className="popia-shield-banner" style={{ margin: 0 }}>
                <ShieldCheck size={18} />
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={popiaConfirmed}
                    onChange={(e) => setPopiaConfirmed(e.target.checked)}
                  />
                  <span>
                    I confirm POPIA privacy rules: learner names and ID numbers stay local and are
                    anonymized before any AI processing.
                  </span>
                </label>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                }}
              >
                <span className="control-label">
                  Upload School Documents ({uploads.length} selected)
                </span>
                <button
                  type="button"
                  className={`toggle-pill-btn ${driveConnected ? 'toggle-pill-btn--active' : ''}`.trim()}
                  onClick={() => setDriveConnected((prev) => !prev)}
                >
                  <Cloud size={14} style={{ marginRight: '0.35rem', verticalAlign: 'middle' }} />
                  {driveConnected ? 'Google Drive Import Connected' : 'Connect Google Drive Import (Optional)'}
                </button>
              </div>

              <div className="upload-cards-grid">
                {UPLOAD_SLOTS.map((slot) => {
                  const slotFiles = uploads.filter((u) => u.slot === slot.key);
                  return (
                    <label key={slot.key} className="upload-drop-card" style={{ cursor: 'pointer' }}>
                      <div className="upload-drop-title">
                        <span>{slot.title}</span>
                        <FileUp size={16} className="accent-primary" />
                      </div>
                      <span className="upload-drop-hint">{slot.hint}</span>
                      <input
                        type="file"
                        multiple
                        accept={slot.accept}
                        onChange={(e) => handleFileChange(slot.key, e)}
                        style={{ fontSize: '0.75rem' }}
                      />
                      {slotFiles.length > 0 && (
                        <div className="canva-tag-row">
                          {slotFiles.map((f, idx) => (
                            <span key={`${f.file.name}-${idx}`} className="canva-tag">
                              {f.file.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </label>
                  );
                })}
              </div>

              <div className="control-group">
                <span className="control-label">Quick Classroom Hardware Check</span>
                <div className="hardware-toggle-grid">
                  <button
                    type="button"
                    className={`format-radio-btn ${
                      hardware.hasProjector ? 'format-radio-btn--active' : ''
                    }`.trim()}
                    onClick={() => setHardware((h) => ({ ...h, hasProjector: !h.hasProjector }))}
                  >
                    <Projector size={16} />
                    <span>Projector</span>
                  </button>
                  <button
                    type="button"
                    className={`format-radio-btn ${
                      hardware.hasPrinter ? 'format-radio-btn--active' : ''
                    }`.trim()}
                    onClick={() => setHardware((h) => ({ ...h, hasPrinter: !h.hasPrinter }))}
                  >
                    <Printer size={16} />
                    <span>A4 Printer</span>
                  </button>
                  <button
                    type="button"
                    className={`format-radio-btn ${
                      hardware.hasOfflineLaptop ? 'format-radio-btn--active' : ''
                    }`.trim()}
                    onClick={() =>
                      setHardware((h) => ({ ...h, hasOfflineLaptop: !h.hasOfflineLaptop }))
                    }
                  >
                    <Laptop size={16} />
                    <span>Offline Laptop</span>
                  </button>
                  <button
                    type="button"
                    className={`format-radio-btn ${
                      hardware.hasTablet ? 'format-radio-btn--active' : ''
                    }`.trim()}
                    onClick={() => setHardware((h) => ({ ...h, hasTablet: !h.hasTablet }))}
                  >
                    <Tablet size={16} />
                    <span>Tablet</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <div className="inset-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontWeight: 700 }}>
                <Sparkles size={18} className="accent-secondary" />
                <span>
                  {ingesting
                    ? 'Parsing files locally, scrubbing POPIA PII, and extracting CAPS structure…'
                    : 'Local Parsing & POPIA-Safe Extraction Complete'}
                </span>
              </div>

              {!ingesting && ingested && (
                <>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {ingested.summaryNote}
                  </p>
                  <div className="attendance-counts">
                    <span className="count-chip count-chip--present">
                      Files Parsed: {ingested.parsedFilesCount}
                    </span>
                    <span className="count-chip count-chip--present">
                      PII Scrubbed: {ingested.piiScrubbedCount}
                    </span>
                    <span className="count-chip">
                      Engine: {ingested.extractionMode === 'live' ? 'Live Gemini API' : 'Offline CAPS Extractor'}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          {step === 4 && (
            <>
              <div className="control-group">
                <label htmlFor="rev-theme" className="control-label">
                  Extracted CAPS Life Skills Theme
                </label>
                <input
                  id="rev-theme"
                  type="text"
                  className="theme-input"
                  value={reviewTheme}
                  onChange={(e) => setReviewTheme(e.target.value)}
                />
              </div>

              <div className="wizard-form-grid">
                <div className="control-group">
                  <label htmlFor="rev-phonics" className="control-label">
                    Weekly Phonics Words
                  </label>
                  <textarea
                    id="rev-phonics"
                    className="control-textarea"
                    rows={2}
                    value={reviewPhonics}
                    onChange={(e) => setReviewPhonics(e.target.value)}
                  />
                </div>
                <div className="control-group">
                  <label htmlFor="rev-sight" className="control-label">
                    Weekly Sight Words
                  </label>
                  <textarea
                    id="rev-sight"
                    className="control-textarea"
                    rows={2}
                    value={reviewSightWords}
                    onChange={(e) => setReviewSightWords(e.target.value)}
                  />
                </div>
                <div className="control-group">
                  <label htmlFor="rev-groups" className="control-label">
                    Ability Groups (Comma-separated)
                  </label>
                  <input
                    id="rev-groups"
                    type="text"
                    className="theme-input"
                    value={reviewGroups}
                    onChange={(e) => setReviewGroups(e.target.value)}
                  />
                </div>
                <div className="control-group">
                  <label htmlFor="rev-cols" className="control-label">
                    Assessment Columns
                  </label>
                  <input
                    id="rev-cols"
                    type="text"
                    className="theme-input"
                    value={reviewColumns}
                    onChange={(e) => setReviewColumns(e.target.value)}
                  />
                </div>
              </div>

              {driveConnected && (
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem' }}>
                  <input
                    type="checkbox"
                    checked={mirrorToDrive}
                    onChange={(e) => setMirrorToDrive(e.target.checked)}
                  />
                  <span>Mirror clean templates to AletheiaTeacher Google Drive folder</span>
                </label>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="wizard-footer">
          <div>
            {step > 1 && (
              <button
                type="button"
                className="action-btn"
                onClick={() => setStep((s) => (s === 4 ? 2 : ((s - 1) as 1 | 2 | 3)))}
              >
                Back
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.55rem' }}>
            {step === 1 && (
              <button
                type="button"
                className="action-btn action-btn--primary"
                disabled={!step1Valid}
                onClick={() => setStep(2)}
              >
                Next: Upload School Docs
              </button>
            )}
            {step === 2 && (
              <button
                type="button"
                className="action-btn action-btn--primary"
                onClick={handleRunIngestion}
              >
                Parse &amp; Extract with Gemini
              </button>
            )}
            {step === 3 && (
              <button
                type="button"
                className="action-btn action-btn--primary"
                disabled={ingesting}
                onClick={() => setStep(4)}
              >
                Review Extracted Setup
              </button>
            )}
            {step === 4 && (
              <button
                type="button"
                className="action-btn action-btn--primary"
                disabled={saving}
                onClick={handleFinishSave}
              >
                {saving ? 'Saving Workspace…' : 'Save & Open Workspace'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
