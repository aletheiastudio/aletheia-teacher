import { useState, type FormEvent } from 'react';
import { Lock, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { APP_VERSION_LABEL, dataProvider } from '../services/dataProvider';
import type { FoundationGrade, TeacherProfile } from '../types/teacher';
import '../styles/document-onboarding.css';

interface TeacherLoginScreenProps {
  existingProfile: TeacherProfile | null;
  onAuthenticated: (profile: TeacherProfile, launchOnboarding: boolean) => void;
}

export function TeacherLoginScreen({
  existingProfile,
  onAuthenticated,
}: TeacherLoginScreenProps) {
  const [teacherName, setTeacherName] = useState(existingProfile?.teacherName ?? '');
  const [grade, setGrade] = useState<FoundationGrade>(existingProfile?.grade ?? 2);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (existingProfile) {
      if (pin.trim() === existingProfile.localPin) {
        onAuthenticated(existingProfile, !existingProfile.onboardingComplete);
      } else {
        setError('Incorrect local PIN. Please try again.');
      }
      return;
    }

    if (!teacherName.trim()) {
      setError('Please enter your name to create your local teacher profile.');
      return;
    }

    if (pin.trim().length < 4) {
      setError('Please set a 4-digit local PIN to protect learner SIAS records.');
      return;
    }

    const created = await dataProvider.saveTeacherProfile({
      teacherName: teacherName.trim(),
      schoolName: '',
      className: `${grade}A`,
      grade,
      languageOfInstruction: 'English',
      localPin: pin.trim(),
      popiaConfirmed: true,
      driveConnected: false,
      hardware: {
        hasProjector: true,
        hasPrinter: true,
        hasOfflineLaptop: true,
        hasTablet: false,
      },
      onboardingComplete: false,
      createdAt: new Date().toISOString(),
    });

    onAuthenticated(created, true);
  };

  return (
    <div className="clean-boot-shell">
      <div className="login-card">
        <div className="login-brand-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span className="topbar-brand-icon" aria-hidden="true">
              <Sparkles size={18} />
            </span>
            <div>
              <strong style={{ fontSize: '1.08rem', display: 'block' }}>AletheiaTeacher</strong>
              <span className="beta-version-badge">{APP_VERSION_LABEL}</span>
            </div>
          </div>
          <ThemeToggle showLabel={false} />
        </div>

        <div>
          <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.25rem' }}>
            {existingProfile
              ? `Welcome back, ${existingProfile.teacherName}`
              : 'Create Local Teacher Profile'}
          </h1>
          <p className="page-subtitle" style={{ margin: 0 }}>
            {existingProfile
              ? 'Enter your local PIN to unlock your offline Foundation Phase workspace.'
              : 'Clean release boot — zero dummy learners or school data. Set up your local profile to launch the 4-Step Onboarding Wizard.'}
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {!existingProfile && (
            <>
              <div className="control-group">
                <label htmlFor="login-teacher-name" className="control-label">
                  Your Name
                </label>
                <input
                  id="login-teacher-name"
                  type="text"
                  className="theme-input"
                  value={teacherName}
                  onChange={(e) => {
                    setTeacherName(e.target.value);
                    setError('');
                  }}
                  placeholder="e.g., Ms. N. Mokoena"
                />
              </div>

              <div className="control-group">
                <span className="control-label">Foundation Phase Grade</span>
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
            </>
          )}

          <div className="control-group">
            <label htmlFor="login-pin" className="control-label">
              {existingProfile ? 'Local Teacher PIN' : 'Set a 4-Digit Local PIN'}
            </label>
            <input
              id="login-pin"
              type="password"
              inputMode="numeric"
              maxLength={6}
              className="theme-input"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError('');
              }}
              placeholder="••••"
            />
          </div>

          {error && <p className="vault-pin-error">{error}</p>}

          <button
            type="submit"
            className="action-btn action-btn--primary"
            style={{ justifyContent: 'center', padding: '0.65rem 1rem' }}
          >
            {existingProfile ? (
              <>
                <Lock size={15} /> Unlock Workspace
              </>
            ) : (
              <>
                <UserPlus size={15} /> Create Local Profile &amp; Start Setup
              </>
            )}
          </button>
        </form>

        <div className="popia-shield-banner" style={{ margin: 0 }}>
          <ShieldCheck size={17} />
          <span>POPIA-First Local Storage • All learner records remain on this computer.</span>
        </div>
      </div>
    </div>
  );
}
