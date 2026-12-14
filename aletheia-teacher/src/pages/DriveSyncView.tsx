import { useEffect, useState, type ChangeEvent } from 'react';
import {
  CloudOff,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  exportLocalBackupPackJson,
  restoreLocalBackupPackFile,
} from '../services/backupService';
import { dataProvider } from '../services/dataProvider';
import type { DriveFolder, DriveSyncSummary } from '../types/teacher';
import '../styles/pages.css';
import '../styles/vault-drive.css';

const GOOGLE_DRIVE_URL = 'https://drive.google.com/';

export function DriveSyncView() {
  const [summary, setSummary] = useState<DriveSyncSummary | null>(null);
  const [folders, setFolders] = useState<DriveFolder[]>([]);
  const [packStatus, setPackStatus] = useState<string | null>(null);

  const handleRestorePack = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const res = await restoreLocalBackupPackFile(file);
    setPackStatus(res.message);
    event.target.value = '';
    if (res.ok) {
      window.setTimeout(() => window.location.reload(), 900);
    }
  };

  useEffect(() => {
    void Promise.all([
      dataProvider.getDriveSyncSummary(),
      dataProvider.getDriveFolders(),
    ]).then(([syncSummary, driveFolders]) => {
      setSummary(syncSummary);
      setFolders(driveFolders);
    });
  }, []);

  if (!summary) {
    return (
      <div className="page-stack">
        <div className="surface-card" style={{ padding: '1.5rem' }}>
          Loading local backup &amp; folder structure…
        </div>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Local Backup &amp; Google Drive</h1>
          <p className="page-subtitle">
            POPIA-safe local PC storage with one-click Class Pack backups and optional manual
            Google Drive upload.
          </p>
        </div>

        <a
          href={GOOGLE_DRIVE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="action-btn"
          style={{ textDecoration: 'none' }}
        >
          <ExternalLink size={15} /> Open Google Drive in Browser
        </a>
      </div>

      {/* Local Backup & Restore Class Pack (Zero Cloud Account Needed) */}
      <section className="drive-summary-card" aria-label="Local Backup and Restore Class Pack">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxWidth: '620px' }}>
          <strong style={{ fontSize: '0.96rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <ShieldCheck size={16} className="accent-success" /> One-Click Local Backup &amp; Restore Class Pack (.json)
          </strong>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Export or restore your entire classroom (roster, custom timetable, rotation stations,
            guided reading logs, ATP progress, SIAS notes &amp; EN/AF preferences) straight to a USB
            or personal PC folder — POPIA-safe with zero cloud account needed.
          </span>
          {packStatus && (
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-success)' }}>
              {packStatus}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={() => {
              const res = exportLocalBackupPackJson();
              setPackStatus(`Exported ${res.filename} (${res.keyCount} sections).`);
            }}
          >
            <Download size={14} /> Export Class Pack (.json)
          </button>
          <label className="action-btn" style={{ cursor: 'pointer' }}>
            <Upload size={14} /> Restore Class Pack (.json)
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleRestorePack(e)}
              style={{ display: 'none' }}
            />
          </label>
        </div>
      </section>

      {/* Honest Local / Cloud Status Card */}
      <section className="drive-summary-card" aria-label="Storage and Google Drive status">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          <span className="drive-root-path">
            <HardDrive size={15} /> Local PC Workspace / {summary.rootFolderName}
          </span>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Storage Mode: {summary.accountLabel} • Automatic cloud sync is not linked in this
            offline build. To back up to Google Drive, export your Class Pack (.json) or Word/PDF
            files and upload them manually in your browser.
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem' }}>
          <span className="status-pill status-pill--attention">
            <CloudOff size={14} /> Google Drive Not Linked (Local Only)
          </span>
        </div>
      </section>

      {/* Recommended Classroom Folder Reference */}
      <section className="drive-folders-list" aria-label="Recommended classroom folder structure">
        {folders.map((folder) => (
          <article key={folder.id} className="drive-folder-card">
            <div className="drive-folder-header">
              <div>
                <h2 className="drive-folder-title">
                  <FolderOpen size={17} className="accent-primary" />
                  <span>{folder.name}</span>
                </h2>
                <p className="drive-folder-desc">{folder.description}</p>
              </div>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem' }}>
                <span className="count-chip">Local PC Folder</span>
              </div>
            </div>

            {folder.files.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                No local files tracked yet. Export worksheets, timetables, or backups from the app
                to store them in your own folder.
              </p>
            ) : (
              <table className="drive-file-table">
                <thead>
                  <tr>
                    <th>File Name</th>
                    <th>Type</th>
                    <th>Size</th>
                    <th>Modified</th>
                    <th>Storage</th>
                  </tr>
                </thead>
                <tbody>
                  {folder.files.map((file) => (
                    <tr key={file.id}>
                      <td style={{ fontWeight: 600 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                          <FileText size={14} className="accent-primary" />
                          {file.name}
                        </span>
                      </td>
                      <td style={{ textTransform: 'uppercase', fontSize: '0.76rem' }}>
                        {file.fileType}
                      </td>
                      <td>{file.sizeLabel}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{file.lastModified}</td>
                      <td>
                        <span className="count-chip">Local PC</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
