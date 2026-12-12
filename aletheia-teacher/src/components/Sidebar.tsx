import type { ReactNode } from 'react';
import {
  CalendarRange,
  ClipboardCheck,
  FileText,
  HardDrive,
  Printer,
  ShieldAlert,
  Sunrise,
} from 'lucide-react';
import { NAV_ITEMS, type NavSectionId } from '../types/navigation';

interface SidebarProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
}

const SECTION_ICONS: Record<NavSectionId, ReactNode> = {
  'morning-ring': <Sunrise size={18} strokeWidth={2} />,
  'caps-planner': <CalendarRange size={18} strokeWidth={2} />,
  'document-studio': <FileText size={18} strokeWidth={2} />,
  'print-studio': <Printer size={18} strokeWidth={2} />,
  assessment: <ClipboardCheck size={18} strokeWidth={2} />,
  'sias-vault': <ShieldAlert size={18} strokeWidth={2} />,
  'drive-sync': <HardDrive size={18} strokeWidth={2} />,
};

export function Sidebar({ activeSection, onSelectSection }: SidebarProps) {
  return (
    <aside className="shell-sidebar" aria-label="Primary workspace navigation">
      <div>
        <div className="sidebar-section-label">Foundation Phase</div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeSection;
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
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <span className="sidebar-footer-title">CAPS • Foundation Phase</span>
        <span className="sidebar-footer-sub">Grade 2B • 32 Learners • DBE Aligned</span>
      </div>
    </aside>
  );
}
