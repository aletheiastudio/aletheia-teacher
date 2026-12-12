export type NavSectionId =
  | 'morning-ring'
  | 'caps-planner'
  | 'document-studio'
  | 'print-studio'
  | 'assessment'
  | 'sias-vault'
  | 'drive-sync';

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
    id: 'caps-planner',
    label: 'CAPS Planner',
    description: 'Foundation Phase ATP pacing for HL, FAL, Maths & Life Skills.',
  },
  {
    id: 'document-studio',
    label: 'Document Studio',
    description: 'Create and export native Word (.docx) worksheets and PowerPoint (.pptx) decks.',
  },
  {
    id: 'print-studio',
    label: 'Print Studio',
    description: 'Generate CAPS-aligned worksheets, phonics flashcards, and Canva templates.',
  },
  {
    id: 'assessment',
    label: '7-Point Assessment',
    description: 'DBE Foundation Phase 1–7 achievement level rubrics and SBA tracking.',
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
];
