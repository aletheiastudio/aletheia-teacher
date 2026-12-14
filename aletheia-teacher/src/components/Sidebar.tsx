import type { ReactNode } from 'react';
import {
  CalendarClock,
  CalendarRange,
  ClipboardCheck,
  FileText,
  HardDrive,
  Presentation,
  Printer,
  Settings,
  ShieldAlert,
  Sunrise,
  Users,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useI18n } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import { NAV_ITEMS, type NavSectionId } from '../types/navigation';
import type { FoundationGrade } from '../types/teacher';

interface SidebarProps {
  activeSection: NavSectionId;
  activeGrade: FoundationGrade;
  learnerCount: number;
  onSelectSection: (section: NavSectionId) => void;
}

const SECTION_ICONS: Record<NavSectionId, ReactNode> = {
  'morning-ring': <Sunrise size={18} strokeWidth={2} />,
  'school-timetable': <CalendarClock size={18} strokeWidth={2} />,
  'caps-planner': <CalendarRange size={18} strokeWidth={2} />,
  'class-roster': <Users size={18} strokeWidth={2} />,
  'document-studio': <FileText size={18} strokeWidth={2} />,
  'docs-slides': <Presentation size={18} strokeWidth={2} />,
  'print-studio': <Printer size={18} strokeWidth={2} />,
  assessment: <ClipboardCheck size={18} strokeWidth={2} />,
  'sias-vault': <ShieldAlert size={18} strokeWidth={2} />,
  'drive-sync': <HardDrive size={18} strokeWidth={2} />,
  settings: <Settings size={18} strokeWidth={2} />,
};

export function Sidebar({
  activeSection,
  activeGrade,
  learnerCount,
  onSelectSection,
}: SidebarProps) {
  const { t } = useI18n();
  const mainItems = NAV_ITEMS.filter((i) => i.id !== 'settings');
  const settingsItem = NAV_ITEMS.find((i) => i.id === 'settings');

  return (
    <aside className="shell-sidebar" aria-label="Primary workspace navigation">
      <div>
        <div className="sidebar-brand">
          <BrandLogo size={36} />
          <div className="sidebar-brand-text">
            <strong>AletheiaTeacher</strong>
            <span>{t('app.subtitle')}</span>
          </div>
        </div>
        <div className="sidebar-section-label">{t('nav.section')}</div>
        <nav className="sidebar-nav">
          {mainItems.map((item) => {
            const isActive = item.id === activeSection;
            const labelKey = `nav.${item.id}` as TranslationKey;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`sidebar-nav-item ${isActive ? 'sidebar-nav-item--active' : ''}`.trim()}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="sidebar-nav-icon" aria-hidden="true">
                  {SECTION_ICONS[item.id]}
                </span>
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {settingsItem && (
          <button
            type="button"
            onClick={() => onSelectSection('settings')}
            className={`sidebar-nav-item ${
              activeSection === 'settings' ? 'sidebar-nav-item--active' : ''
            }`.trim()}
            aria-current={activeSection === 'settings' ? 'page' : undefined}
          >
            <span className="sidebar-nav-icon" aria-hidden="true">
              {SECTION_ICONS.settings}
            </span>
            <span>{t('nav.settings')}</span>
          </button>
        )}

        <div className="sidebar-footer">
          <span className="sidebar-footer-title">
            {t('topbar.grade')} {activeGrade}
          </span>
          <span className="sidebar-footer-sub">
            {learnerCount} {learnerCount === 1 ? t('sidebar.learner') : t('sidebar.learners')} •{' '}
            {t('sidebar.dbeAligned')}
          </span>
        </div>
      </div>
    </aside>
  );
}
