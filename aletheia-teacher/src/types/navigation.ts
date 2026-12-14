export type NavSectionId =
  | 'morning-ring'
  | 'school-timetable'
  | 'caps-planner'
  | 'class-roster'
  | 'document-studio'
  | 'docs-slides'
  | 'print-studio'
  | 'assessment'
  | 'sias-vault'
  | 'drive-sync'
  | 'settings';

export interface NavItem {
  id: NavSectionId;
  label: string;
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'morning-ring',
    label: 'Morning Ring & Today',
    description: 'Daily register, weather chart, calendar talk, and classroom routine.',
  },
  {
    id: 'school-timetable',
    label: 'School Timetable',
    description: 'Customizable Mon–Fri periods, breaks, dismissal times, print & .docx export.',
  },
  {
    id: 'caps-planner',
    label: 'CAPS Planner',
    description: 'Foundation Phase ATP pacing for HL, FAL, Maths & Life Skills.',
  },
  {
    id: 'class-roster',
    label: 'Class List',
    description: 'Spreadsheet-like class list manager, Excel/CEMIS import, and custom fields.',
  },
  {
    id: 'document-studio',
    label: 'Document Studio',
    description: 'Block-based Word (.docx) and PowerPoint (.pptx) builder with auto-create.',
  },
  {
    id: 'docs-slides',
    label: 'Docs & Slides',
    description: 'Built-in Word page editor and PowerPoint slide builder with AI Co-Pilot and saved drafts.',
  },
  {
    id: 'print-studio',
    label: 'Print Studio',
    description: 'Generate CAPS-aligned A4 worksheets, flashcards, and Canva templates.',
  },
  {
    id: 'assessment',
    label: '7-Point Assessment',
    description: 'DBE Foundation Phase 1–7 rubrics, report comments, and Western Cape CEMIS.',
  },
  {
    id: 'sias-vault',
    label: 'SIAS Support Vault',
    description: 'Learner profiles, SNA1/SNA2 interventions, and SBST referral documentation.',
  },
  {
    id: 'drive-sync',
    label: 'Google Drive Sync',
    description: 'Automatic backup and folder sync with your AletheiaTeacher Drive workspace.',
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Classroom defaults, Setup Wizard, Gemini AI, Canva, and optional security lock.',
  },
];
