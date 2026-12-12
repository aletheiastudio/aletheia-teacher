import type { ReactNode } from 'react';
import { TopBar } from './TopBar';
import { Sidebar } from './Sidebar';
import { GeminiDrawer } from './GeminiDrawer';
import type { NavSectionId } from '../types/navigation';
import '../styles/shell.css';

interface AppShellProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  isGeminiOpen: boolean;
  onToggleGemini: () => void;
  onOpenOnboarding: () => void;
  onOpenFeedback: () => void;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  isGeminiOpen,
  onToggleGemini,
  onOpenOnboarding,
  onOpenFeedback,
  children,
}: AppShellProps) {
  return (
    <div className="shell-root">
      <TopBar
        isGeminiOpen={isGeminiOpen}
        onToggleGemini={onToggleGemini}
        onDriveSyncClick={() => onSelectSection('drive-sync')}
        onCanvaClick={() => onSelectSection('print-studio')}
        onOpenOnboarding={onOpenOnboarding}
        onOpenFeedback={onOpenFeedback}
      />

      <div className="shell-body">
        <Sidebar activeSection={activeSection} onSelectSection={onSelectSection} />

        <main className="shell-main">{children}</main>

        <GeminiDrawer isOpen={isGeminiOpen} onClose={onToggleGemini} />
      </div>
    </div>
  );
}
