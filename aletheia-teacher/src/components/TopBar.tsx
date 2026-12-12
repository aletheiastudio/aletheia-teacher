import { useEffect, useState } from 'react';
import {
  CloudCheck,
  FlaskConical,
  FolderUp,
  MessageSquarePlus,
  Palette,
  Sparkles,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import {
  CANVA_STATUS_EVENT,
  canvaService,
  type CanvaConnectionStatus,
} from '../services/canvaService';
import { APP_VERSION_LABEL, dataProvider } from '../services/dataProvider';
import type { ClassContext } from '../types/teacher';

interface TopBarProps {
  isGeminiOpen: boolean;
  onToggleGemini: () => void;
  onDriveSyncClick: () => void;
  onCanvaClick: () => void;
  onOpenOnboarding: () => void;
  onOpenFeedback: () => void;
}

export function TopBar({
  isGeminiOpen,
  onToggleGemini,
  onDriveSyncClick,
  onCanvaClick,
  onOpenOnboarding,
  onOpenFeedback,
}: TopBarProps) {
  const [canvaStatus, setCanvaStatus] = useState<CanvaConnectionStatus | null>(null);
  const [classContext, setClassContext] = useState<ClassContext | null>(null);
  const isDemo = dataProvider.isDemoMode();

  useEffect(() => {
    let active = true;
    Promise.all([canvaService.getConnectionStatus(), dataProvider.getClassContext()]).then(
      ([status, ctx]) => {
        if (!active) return;
        setCanvaStatus(status);
        setClassContext(ctx);
      },
    );

    const handleStatusChange = (event: Event) => {
      const custom = event as CustomEvent<CanvaConnectionStatus>;
      if (custom.detail) {
        setCanvaStatus(custom.detail);
      } else {
        void canvaService.getConnectionStatus().then((s) => setCanvaStatus(s));
      }
    };

    window.addEventListener(CANVA_STATUS_EVENT, handleStatusChange);
    return () => {
      active = false;
      window.removeEventListener(CANVA_STATUS_EVENT, handleStatusChange);
    };
  }, []);

  const canvaConnected = Boolean(canvaStatus?.connected);
  const canvaLabel = canvaConnected
    ? canvaStatus?.planTier === 'Canva Pro'
      ? 'Canva Pro'
      : 'Canva Edu'
    : 'Canva';

  return (
    <header className="shell-topbar">
      <div className="topbar-left">
        <div className="topbar-brand">
          <span className="topbar-brand-icon" aria-hidden="true">
            <Sparkles size={17} strokeWidth={2.2} />
          </span>
          <span>AletheiaTeacher</span>
          <span className="beta-version-badge">{APP_VERSION_LABEL}</span>
        </div>

        {isDemo ? (
          <span className="topbar-demo-badge" title="Active demonstration class context">
            <FlaskConical size={13} aria-hidden="true" />
            <span>Demo Mode: Grade 2B • Term 1 Week 4</span>
          </span>
        ) : (
          <span className="beta-version-badge" title="Active teacher classroom">
            Grade {classContext?.grade ?? 2}
            {classContext?.className ? ` ${classContext.className}` : ''} • Term{' '}
            {classContext?.term ?? 1}
          </span>
        )}
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="topbar-utility-btn"
          onClick={onOpenOnboarding}
          title="Open 4-Step Onboarding & School Document Upload Wizard"
        >
          <FolderUp size={14} aria-hidden="true" />
          <span>Setup &amp; Upload School Docs</span>
        </button>

        <button
          type="button"
          className="topbar-utility-btn"
          onClick={onOpenFeedback}
          title="Send Beta 0.1 classroom feedback"
        >
          <MessageSquarePlus size={14} aria-hidden="true" />
          <span>Beta Feedback</span>
        </button>

        <button
          type="button"
          className={`canva-status-pill ${canvaConnected ? 'canva-status-pill--connected' : ''}`.trim()}
          onClick={onCanvaClick}
          title={
            canvaConnected
              ? `Connected as ${canvaStatus?.planTier} — Open Canva Template Studio`
              : 'Connect Canva Pro or Canva for Education in Print Studio'
          }
        >
          <Palette size={14} className="canva-pill-icon" aria-hidden="true" />
          <span>{canvaLabel}</span>
        </button>

        <button
          type="button"
          className="drive-sync-pill"
          onClick={onDriveSyncClick}
          title="Open Google Drive Sync settings"
        >
          <span className="drive-sync-dot" aria-hidden="true" />
          <CloudCheck size={15} className="drive-sync-icon" aria-hidden="true" />
          <span>Synced • AletheiaTeacher</span>
        </button>

        <ThemeToggle showLabel={false} />

        <button
          type="button"
          onClick={onToggleGemini}
          className={`copilot-toggle-btn ${isGeminiOpen ? 'copilot-toggle-btn--active' : ''}`.trim()}
          aria-expanded={isGeminiOpen}
          aria-controls="gemini-copilot-drawer"
          title={isGeminiOpen ? 'Close Gemini Co-Pilot drawer' : 'Open Gemini Co-Pilot drawer'}
        >
          <Sparkles size={15} aria-hidden="true" />
          <span>Gemini</span>
        </button>
      </div>
    </header>
  );
}
