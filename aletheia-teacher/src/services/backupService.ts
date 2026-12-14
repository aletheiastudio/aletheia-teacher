import { saveAs } from 'file-saver';
import { APP_SEMVER, WORKSPACE_CHANGE_EVENT } from './dataProvider';

export interface AletheiaBackupPack {
  format: 'aletheia-teacher-class-pack-v1';
  appVersion: string;
  exportedAt: string;
  popiaNotice: string;
  storage: Record<string, string>;
}

const BACKUP_KEY_PREFIX = 'aletheia-';

/**
 * Collects all local AletheiaTeacher data keys (roster, custom timetable,
 * rotation stations, guided reading logs, ATP milestones, SIAS notes,
 * Saved Docs & Slides drafts, custom fonts/settings, EN/AF & theme prefs)
 * while excluding nothing that belongs to the teacher's classroom.
 */
export function buildLocalBackupPack(): AletheiaBackupPack {
  const storage: Record<string, string> = {};
  if (typeof window !== 'undefined') {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(BACKUP_KEY_PREFIX)) continue;
      // Do not export external API keys in shared/portable class packs for security
      if (key.includes('api-key') || key.startsWith('aletheia-ai-key-')) continue;
      const val = window.localStorage.getItem(key);
      if (val !== null) {
        storage[key] = val;
      }
    }
  }
  return {
    format: 'aletheia-teacher-class-pack-v1',
    appVersion: APP_SEMVER,
    exportedAt: new Date().toISOString(),
    popiaNotice:
      'Contains local classroom records (roster, marks, SIAS notes). Store securely on your personal Windows PC or encrypted USB drive in accordance with POPIA.',
    storage,
  };
}

export function exportLocalBackupPackJson(): { filename: string; keyCount: number } {
  const pack = buildLocalBackupPack();
  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `AletheiaTeacher_ClassPack_${dateTag}.json`;
  const blob = new Blob([JSON.stringify(pack, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  saveAs(blob, filename);
  return { filename, keyCount: Object.keys(pack.storage).length };
}

export async function restoreLocalBackupPackFile(file: File): Promise<{
  ok: boolean;
  restoredKeys: number;
  message: string;
}> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text) as Partial<AletheiaBackupPack>;
    if (
      parsed.format !== 'aletheia-teacher-class-pack-v1' ||
      !parsed.storage ||
      typeof parsed.storage !== 'object'
    ) {
      return {
        ok: false,
        restoredKeys: 0,
        message: 'Invalid file format. Please select an AletheiaTeacher Class Pack (.json) file.',
      };
    }

    let restoredKeys = 0;
    for (const [key, val] of Object.entries(parsed.storage)) {
      if (!key.startsWith(BACKUP_KEY_PREFIX) || typeof val !== 'string') continue;
      window.localStorage.setItem(key, val);
      restoredKeys += 1;
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(WORKSPACE_CHANGE_EVENT));
    }

    return {
      ok: true,
      restoredKeys,
      message: `Restored ${restoredKeys} classroom data section(s) from ${file.name}. Reloading workspace…`,
    };
  } catch {
    return {
      ok: false,
      restoredKeys: 0,
      message: 'Could not read backup file. Make sure it is a valid .json Class Pack.',
    };
  }
}
