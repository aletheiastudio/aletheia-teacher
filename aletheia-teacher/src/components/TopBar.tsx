import { Sparkles } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { useI18n } from '../i18n/LanguageContext';
import { APP_VERSION_LABEL } from '../services/dataProvider';
import type { FoundationGrade } from '../types/teacher';

interface TopBarProps {
  activeGrade: FoundationGrade;
  onSelectGrade: (grade: FoundationGrade) => void;
  isGeminiOpen: boolean;
  onToggleGemini: () => void;
}

export function TopBar({
  activeGrade,
  onSelectGrade,
  isGeminiOpen,
  onToggleGemini,
}: TopBarProps) {
  const { lang, setLang, t } = useI18n();

  return (
    <header className="shell-topbar">
      <div className="topbar-left">
        <div className="topbar-brand">
          <BrandLogo size={30} className="brand-logo--topbar" />
          <span>AletheiaTeacher</span>
          <span className="beta-version-badge">{APP_VERSION_LABEL}</span>
        </div>
      </div>

      <div className="topbar-center">
        <div className="grade-switcher" role="tablist" aria-label="Active Foundation Phase grade">
          {([1, 2, 3] as const).map((g) => (
            <button
              key={g}
              type="button"
              role="tab"
              aria-selected={activeGrade === g}
              className={`grade-switcher-btn ${
                activeGrade === g ? 'grade-switcher-btn--active' : ''
              }`.trim()}
              onClick={() => onSelectGrade(g)}
            >
              {t('topbar.grade')} {g}
            </button>
          ))}
        </div>
      </div>

      <div className="topbar-right">
        <div
          className="grade-switcher"
          role="group"
          aria-label={t('topbar.langToggleTitle')}
          title={t('topbar.langToggleTitle')}
        >
          <button
            type="button"
            className={`grade-switcher-btn ${lang === 'en' ? 'grade-switcher-btn--active' : ''}`.trim()}
            onClick={() => setLang('en')}
          >
            EN
          </button>
          <button
            type="button"
            className={`grade-switcher-btn ${lang === 'af' ? 'grade-switcher-btn--active' : ''}`.trim()}
            onClick={() => setLang('af')}
          >
            AF
          </button>
        </div>

        <ThemeToggle />

        <button
          type="button"
          onClick={onToggleGemini}
          className={`copilot-toggle-btn ${isGeminiOpen ? 'copilot-toggle-btn--active' : ''}`.trim()}
          aria-expanded={isGeminiOpen}
          aria-controls="gemini-copilot-drawer"
          title={isGeminiOpen ? 'Close Co-Pilot drawer' : 'Open Co-Pilot drawer'}
        >
          <Sparkles size={15} aria-hidden="true" />
          <span>{t('topbar.copilot')}</span>
        </button>
      </div>
    </header>
  );
}
