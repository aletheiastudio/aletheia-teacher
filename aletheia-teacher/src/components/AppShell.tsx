import type { ReactNode } from 'react';
import { TopBar } from './TopBar';
import { Sidebar } from './Sidebar';
import { GeminiDrawer } from './GeminiDrawer';
import type { NavSectionId } from '../types/navigation';
import type { FoundationGrade } from '../types/teacher';
import '../styles/shell.css';

interface AppShellProps {
  activeSection: NavSectionId;
  activeGrade: FoundationGrade;
  learnerCount: number;
  onSelectGrade: (grade: FoundationGrade) => void;
  onSelectSection: (section: NavSectionId) => void;
  isGeminiOpen: boolean;
  onToggleGemini: () => void;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  activeGrade,
  learnerCount,
  onSelectGrade,
  onSelectSection,
  isGeminiOpen,
  onToggleGemini,
  children,
}: AppShellProps) {
  return (
    <div className="shell-root">
      <TopBar
        activeGrade={activeGrade}
        onSelectGrade={onSelectGrade}
        isGeminiOpen={isGeminiOpen}
        onToggleGemini={onToggleGemini}
      />

      <div className="shell-body">
        <Sidebar
          activeSection={activeSection}
          activeGrade={activeGrade}
          learnerCount={learnerCount}
          onSelectSection={onSelectSection}
        />

        <main className="shell-main">{children}</main>

        <GeminiDrawer isOpen={isGeminiOpen} onClose={onToggleGemini} />
      </div>
    </div>
  );
}
