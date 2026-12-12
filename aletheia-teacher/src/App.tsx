import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { BetaFeedbackModal } from './components/BetaFeedbackModal';
import { OnboardingWizard } from './components/OnboardingWizard';
import { TeacherLoginScreen } from './components/TeacherLoginScreen';
import { DashboardMorningRing } from './pages/DashboardMorningRing';
import { CapsPlanner } from './pages/CapsPlanner';
import { DocumentStudio } from './pages/DocumentStudio';
import { PrintStudio } from './pages/PrintStudio';
import { AssessmentHub } from './pages/AssessmentHub';
import { SiasSupportVault } from './pages/SiasSupportVault';
import { DriveSyncView } from './pages/DriveSyncView';
import { dataProvider } from './services/dataProvider';
import type { NavSectionId } from './types/navigation';
import type { TeacherProfile } from './types/teacher';
import './App.css';

function App() {
  const isDemoMode = dataProvider.isDemoMode();
  const [booting, setBooting] = useState(!isDemoMode);
  const [authenticated, setAuthenticated] = useState(isDemoMode);
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSectionId>('morning-ring');
  const [isGeminiOpen, setIsGeminiOpen] = useState(true);
  const [workspaceRefreshKey, setWorkspaceRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    dataProvider.getTeacherProfile().then((storedProfile) => {
      if (!active) return;
      setProfile(storedProfile);
      setBooting(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (booting) {
    return (
      <div className="clean-boot-shell">
        <div className="surface-card" style={{ padding: '1.5rem 2rem' }}>
          Starting AletheiaTeacher Beta 0.1…
        </div>
      </div>
    );
  }

  if (!isDemoMode && !authenticated) {
    return (
      <TeacherLoginScreen
        existingProfile={profile}
        onAuthenticated={(signedInProfile, launchOnboarding) => {
          setProfile(signedInProfile);
          setAuthenticated(true);
          if (launchOnboarding) {
            setOnboardingOpen(true);
          }
        }}
      />
    );
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'morning-ring':
        return <DashboardMorningRing key={`mr-${workspaceRefreshKey}`} />;
      case 'caps-planner':
        return <CapsPlanner key={`cp-${workspaceRefreshKey}`} />;
      case 'document-studio':
        return <DocumentStudio key={`ds-${workspaceRefreshKey}`} />;
      case 'print-studio':
        return <PrintStudio key={`ps-${workspaceRefreshKey}`} />;
      case 'assessment':
        return <AssessmentHub key={`ah-${workspaceRefreshKey}`} />;
      case 'sias-vault':
        return <SiasSupportVault key={`sv-${workspaceRefreshKey}`} />;
      case 'drive-sync':
        return <DriveSyncView key={`dv-${workspaceRefreshKey}`} />;
    }
  };

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        isGeminiOpen={isGeminiOpen}
        onToggleGemini={() => setIsGeminiOpen((prev) => !prev)}
        onOpenOnboarding={() => setOnboardingOpen(true)}
        onOpenFeedback={() => setFeedbackOpen(true)}
      >
        {renderSection()}
      </AppShell>

      <OnboardingWizard
        isOpen={onboardingOpen}
        initialProfile={profile}
        canClose={isDemoMode || Boolean(profile?.onboardingComplete)}
        onClose={() => setOnboardingOpen(false)}
        onComplete={() => {
          setOnboardingOpen(false);
          void dataProvider.getTeacherProfile().then((updated) => setProfile(updated));
          setWorkspaceRefreshKey((k) => k + 1);
        }}
      />

      <BetaFeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </>
  );
}

export default App;
