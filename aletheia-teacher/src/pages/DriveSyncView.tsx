import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Cloud,
  FileText,
  FolderOpen,
  RefreshCw,
} from 'lucide-react';
import { dataProvider } from '../services/dataProvider';
import type { DriveFolder, DriveSyncSummary } from '../types/teacher';
import '../styles/pages.css';
import '../styles/vault-drive.css';

export function DriveSyncView() {
  const [summary, setSummary] = useState<DriveSyncSummary | null>(null);
  const [folders, setFolders] = useState<DriveFolder[]>([]);
  const [syncing, setSyncing] = useState(false);

  const loadDriveState = async () => {
    const [syncSummary, driveFolders] = await Promise.all([
      dataProvider.getDriveSyncSummary(),
      dataProvider.getDriveFolders(),
    ]);
    setSummary(syncSummary);
    setFolders(driveFolders);
  };

  useEffect(() => {
    void loadDriveState();
  }, []);

  const handleSimulateSync = async () => {
    setSyncing(true);
    await new Promise((resolve) => window.setTimeout(resolve, 450));
    await dataProvider.triggerDriveSync();
    await loadDriveState();
    setSyncing(false);
  };

  if (!summary) {
    return (
      <div className="page-stack">
        <div className="surface-card" style={{ padding: '1.5rem' }}>
          Loading Google Drive workspace status…
        </div>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Google Drive Sync</h1>
          <p className="page-subtitle">
            Structured intake folders synced with your {summary.rootFolderName} Drive workspace.
          </p>
        </div>

        <button
          type="button"
          className="action-btn action-btn--primary"
          onClick={handleSimulateSync}
          disabled={syncing}
        >
          <RefreshCw size={15} className={syncing ? 'spin-icon' : ''} />
          {syncing ? 'Syncing…' : 'Simulate Sync Now'}
        </button>
      </div>

      {/* Root Folder Summary Card */}
      <section className="drive-summary-card" aria-label="Google Drive sync summary">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          <span className="drive-root-path">
            <Cloud size={15} /> Google Drive / {summary.rootFolderName}
          </span>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Account: {summary.accountLabel} • {summary.totalFolders} intake folders •{' '}
            {summary.totalFiles} files tracked
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem' }}>
          <span className="count-chip">Last Synced: {summary.lastSyncedAt}</span>
          {summary.pendingCount > 0 ? (
            <span className="status-pill status-pill--attention">
              <Clock size={14} /> {summary.pendingCount} Pending Upload
            </span>
          ) : (
            <span className="status-pill status-pill--on-track">
              <CheckCircle2 size={14} /> All 5 Folders Synced
            </span>
          )}
        </div>
      </section>

      {/* 5 Intake Subfolders */}
      <section className="drive-folders-list" aria-label="AletheiaTeacher intake subfolders">
        {folders.map((folder) => {
          const isPending = folder.syncState === 'pending';
          return (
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
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    {folder.lastSyncedAt}
                  </span>
                  <span
                    className={`status-pill ${
                      isPending ? 'status-pill--attention' : 'status-pill--on-track'
                    }`}
                  >
                    {isPending ? (
                      <>
                        <Clock size={13} /> Pending
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={13} /> Synced
                      </>
                    )}
                  </span>
                </div>
              </div>

              <table className="drive-file-table">
                <thead>
                  <tr>
                    <th>File Name</th>
                    <th>Type</th>
                    <th>Size</th>
                    <th>Modified</th>
                    <th>Checklist Status</th>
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
                        <span
                          className={`status-pill ${
                            file.syncState === 'synced'
                              ? 'status-pill--on-track'
                              : 'status-pill--attention'
                          }`}
                        >
                          {file.syncState === 'synced' ? 'Uploaded' : 'Queued'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </article>
          );
        })}
      </section>
    </div>
  );
}
