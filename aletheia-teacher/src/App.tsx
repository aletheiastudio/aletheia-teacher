import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { BetaFeedbackModal } from './components/BetaFeedbackModal';
import { OnboardingWizard } from './components/OnboardingWizard';
import { TeacherLoginScreen } from './components/TeacherLoginScreen';
import { DashboardMorningRing } from './pages/DashboardMorningRing';
import { SchoolTimetableView } from './pages/SchoolTimetableView';
import { CapsPlanner } from './pages/CapsPlanner';
import { ClassRosterView } from './pages/ClassRosterView';
import { DocumentStudio } from './pages/DocumentStudio';
import { DocsSlidesStudio } from './pages/DocsSlidesStudio';
import { PrintStudio } from './pages/PrintStudio';
import { AssessmentHub } from './pages/AssessmentHub';
import { SiasSupportVault } from './pages/SiasSupportVault';
import { DriveSyncView } from './pages/DriveSyncView';
import { SettingsView } from './pages/SettingsView';
import {
  APP_VERSION_LABEL,
  dataProvider,
  WORKSPACE_CHANGE_EVENT,
} from './services/dataProvider';
import type { NavSectionId } from './types/navigation';
import type {
  AppSettings,
  FoundationGrade,
  SiasDraft,
  TeacherProfile,
} from './types/teacher';
import './App.css';

function App() {
  const [booting, setBooting] = useState(true);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [learnerCount, setLearnerCount] = useState(0);
  const [isLocked, setIsLocked] = useState(false);

  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSectionId>('morning-ring');
  const [isGeminiOpen, setIsGeminiOpen] = useState(false);
  const [pendingSiasDraft, setPendingSiasDraft] = useState<SiasDraft | null>(null);

  const refreshAppState = async (isInitial = false) => {
    const [loadedSettings, loadedProfile, learners] = await Promise.all([
      dataProvider.getSettings(),
      dataProvider.getTeacherProfile(),
      dataProvider.getLearners(),
    ]);
    setSettings(loadedSettings);
    setProfile(loadedProfile);
    setLearnerCount(learners.length);

    if (isInitial) {
      // Security lock is disabled by default so teachers aren't blocked by login screens unless turned on
      setIsLocked(Boolean(loadedSettings.pinLockEnabled));
      // Offer the Setup Wizard on first clean launch, with one-click skip straight to the app
      if (!dataProvider.isDemoMode() && !loadedSettings.onboardingDismissed) {
        setOnboardingOpen(true);
      }
      setBooting(false);
    }
  };

  useEffect(() => {
    void refreshAppState(true);
    const handler = () => void refreshAppState(false);
    window.addEventListener(WORKSPACE_CHANGE_EVENT, handler);
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, handler);
  }, []);

  // Optional idle auto-lock when teacher enables it in Settings -> Security
  useEffect(() => {
    if (!settings?.pinLockEnabled || !settings.idleAutoLockMinutes || isLocked) {
      return;
    }
    const timeoutMs = settings.idleAutoLockMinutes * 60 * 1000;
    let timer = window.setTimeout(() => setIsLocked(true), timeoutMs);
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIsLocked(true), timeoutMs);
    };
    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keydown', resetTimer);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('keydown', resetTimer);
    };
  }, [settings?.pinLockEnabled, settings?.idleAutoLockMinutes, isLocked]);

  if (booting || !settings) {
    return (
      <div className="clean-boot-shell">
        <div className="surface-card" style={{ padding: '1.5rem 2rem' }}>
          Starting AletheiaTeacher {APP_VERSION_LABEL}…
        </div>
      </div>
    );
  }

  if (isLocked) {
    const lockProfile: TeacherProfile = profile ?? {
      teacherName: settings.teacherName || 'Teacher',
      schoolName: settings.schoolName,
      className: settings.className,
      grade: settings.grade,
      languageOfInstruction: settings.languageOfInstruction,
      localPin: settings.localPin || '1234',
      popiaConfirmed: true,
      driveConnected: false,
      hardware: {
        hasProjector: true,
        hasPrinter: true,
        hasOfflineLaptop: true,
        hasTablet: false,
      },
      onboardingComplete: true,
      createdAt: new Date().toISOString(),
    };
    return (
      <TeacherLoginScreen
        existingProfile={lockProfile}
        onAuthenticated={() => setIsLocked(false)}
      />
    );
  }

  const handleSelectGrade = (grade: FoundationGrade) => {
    void dataProvider.setActiveGrade(grade);
  };

  const handleDismissOnboarding = () => {
    setOnboardingOpen(false);
    void dataProvider.updateSettings({ onboardingDismissed: true });
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'morning-ring':
        return (
          <DashboardMorningRing
            onCreateSiasDraft={(draft) => {
              setPendingSiasDraft(draft);
              setActiveSection('sias-vault');
            }}
          />
        );
      case 'school-timetable':
        return <SchoolTimetableView />;
      case 'caps-planner':
        return <CapsPlanner />;
      case 'class-roster':
        return <ClassRosterView />;
      case 'document-studio':
        return <DocumentStudio />;
      case 'docs-slides':
        return <DocsSlidesStudio />;
      case 'print-studio':
        return <PrintStudio onOpenSettings={() => setActiveSection('settings')} />;
      case 'assessment':
        return (
          <AssessmentHub
            onCreateSiasDraft={(draft) => {
              setPendingSiasDraft(draft);
              setActiveSection('sias-vault');
            }}
          />
        );
      case 'sias-vault':
        return (
          <SiasSupportVault
            pendingDraft={pendingSiasDraft}
            onClearPendingDraft={() => setPendingSiasDraft(null)}
          />
        );
      case 'drive-sync':
        return <DriveSyncView />;
      case 'settings':
        return (
          <SettingsView
            onOpenOnboarding={() => setOnboardingOpen(true)}
            onOpenFeedback={() => setFeedbackOpen(true)}
            onQuickLock={() => setIsLocked(true)}
          />
        );
    }
  };

  return (
    <>
      <AppShell
        activeSection={activeSection}
        activeGrade={settings.grade}
        learnerCount={learnerCount}
        onSelectGrade={handleSelectGrade}
        onSelectSection={setActiveSection}
        isGeminiOpen={isGeminiOpen}
        onToggleGemini={() => setIsGeminiOpen((prev) => !prev)}
      >
        {renderSection()}
      </AppShell>

      <OnboardingWizard
        isOpen={onboardingOpen}
        initialProfile={profile}
        canClose
        onClose={handleDismissOnboarding}
        onComplete={() => {
          setOnboardingOpen(false);
          void dataProvider.updateSettings({ onboardingDismissed: true });
        }}
      />

      <BetaFeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </>
  );
}

export default App;
