const { app, BrowserWindow, Menu, Tray, dialog, ipcMain, nativeImage, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_UPDATE_URL =
  'https://pub-458d3130792a4c6f8b8bb1a59c802964.r2.dev/AletheiaTeacher';
const UPDATE_URL = (
  process.env.R2_UPDATE_URL ||
  process.env.VITE_R2_PUBLIC_URL ||
  DEFAULT_UPDATE_URL
).replace(/\/+$/, '');

let mainWindow = null;
let appTray = null;
let autoUpdater = null;
let updaterState = {
  status: 'idle',
  currentVersion: app.getVersion(),
  feedUrl: UPDATE_URL,
  message: 'Ready to check Cloudflare R2 release channel.',
};

function emitStatus(patch) {
  updaterState = {
    ...updaterState,
    ...patch,
    currentVersion: app.getVersion(),
    feedUrl: UPDATE_URL,
  };
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('aletheia-updater:status', updaterState);
  }
  return updaterState;
}

function setupAutoUpdater() {
  if (!app.isPackaged) {
    emitStatus({
      status: 'dev-mode',
      message: 'Auto-updates are only active in the packaged desktop app.',
    });
    return;
  }

  try {
    const { autoUpdater: updater } = require('electron-updater');
    let log = null;
    try {
      log = require('electron-log');
      log.transports.file.level = 'info';
    } catch {
      log = null;
    }
    autoUpdater = updater;
    if (log) autoUpdater.logger = log;
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.setFeedURL({ provider: 'generic', url: UPDATE_URL, channel: 'latest' });
    autoUpdater.allowPrerelease = true;

    autoUpdater.on('checking-for-update', () =>
      emitStatus({ status: 'checking', message: 'Checking Cloudflare R2 for updates…' }),
    );
    autoUpdater.on('update-available', (info) =>
      emitStatus({
        status: 'available',
        availableVersion: info.version,
        releaseDate: info.releaseDate,
        checkedAt: new Date().toLocaleTimeString(),
        message: `Version ${info.version} is available.`,
      }),
    );
    autoUpdater.on('update-not-available', () =>
      emitStatus({
        status: 'not-available',
        checkedAt: new Date().toLocaleTimeString(),
        message: `You are running the latest version (${app.getVersion()}).`,
      }),
    );
    autoUpdater.on('download-progress', (p) =>
      emitStatus({
        status: 'progress',
        percent: p.percent,
        bytesPerSecond: p.bytesPerSecond,
        transferred: p.transferred,
        total: p.total,
        message: undefined,
      }),
    );
    autoUpdater.on('update-downloaded', (info) => {
      emitStatus({
        status: 'downloaded',
        availableVersion: info.version,
        percent: 100,
        message: `Version ${info.version} downloaded. Restart to install.`,
      });

      if (mainWindow && !mainWindow.isDestroyed()) {
        void dialog
          .showMessageBox(mainWindow, {
            type: 'info',
            title: 'Update Ready — AletheiaTeacher',
            message: `AletheiaTeacher ${info.version} is ready to install.`,
            detail:
              'Restart now to apply the update, or choose Later to install automatically the next time you close the app.',
            buttons: ['Restart & Install', 'Later'],
            defaultId: 0,
            cancelId: 1,
          })
          .then(({ response }) => {
            if (response === 0 && autoUpdater) {
              autoUpdater.quitAndInstall();
            }
          })
          .catch(() => {});
      }
    });
    autoUpdater.on('error', (err) =>
      emitStatus({
        status: 'error',
        checkedAt: new Date().toLocaleTimeString(),
        message: `Update check skipped (offline or feed unavailable): ${
          err && err.message ? err.message.split('\n')[0] : 'unknown error'
        }`,
      }),
    );

    // Non-blocking startup check; offline school PCs simply report an error status.
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch(() => {});
    }, 8000);
  } catch (err) {
    emitStatus({
      status: 'error',
      message: `Updater unavailable: ${err && err.message ? err.message : 'unknown'}`,
    });
  }
}

function registerIpc() {
  ipcMain.handle('aletheia-updater:get-status', () => updaterState);
  ipcMain.handle('aletheia-updater:check', async () => {
    if (!autoUpdater) {
      return emitStatus({
        status: app.isPackaged ? 'error' : 'dev-mode',
        checkedAt: new Date().toLocaleTimeString(),
        message: app.isPackaged
          ? 'Updater not initialised.'
          : 'Auto-updates are only active in the packaged desktop app.',
      });
    }
    try {
      await autoUpdater.checkForUpdates();
    } catch {
      /* status emitted via error event */
    }
    return updaterState;
  });
  ipcMain.handle('aletheia-updater:download', async () => {
    if (!autoUpdater) return updaterState;
    try {
      await autoUpdater.downloadUpdate();
    } catch {
      /* status emitted via error event */
    }
    return updaterState;
  });
  ipcMain.handle('aletheia-updater:quit-and-install', () => {
    if (autoUpdater) autoUpdater.quitAndInstall();
  });

  ipcMain.handle('aletheia-print:save-pdf', async (_event, options = {}) => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      return { ok: false, error: 'Main window is not available.' };
    }
    const rawName =
      typeof options.defaultFileName === 'string' && options.defaultFileName.trim()
        ? options.defaultFileName.trim()
        : 'AletheiaTeacher-Document.pdf';
    const safeBase = rawName.replace(/[<>:"/\\|?*]+/g, '_');
    const defaultFileName = safeBase.toLowerCase().endsWith('.pdf') ? safeBase : `${safeBase}.pdf`;

    try {
      const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
        title: 'Save PDF — AletheiaTeacher',
        defaultPath: path.join(app.getPath('documents'), defaultFileName),
        filters: [{ name: 'PDF Document (*.pdf)', extensions: ['pdf'] }],
      });

      if (canceled || !filePath) {
        return { ok: false, canceled: true };
      }

      const pdfBuffer = await mainWindow.webContents.printToPDF({
        pageSize: 'A4',
        landscape: Boolean(options.landscape),
        printBackground: true,
        preferCSSPageSize: false,
        margins: {
          top: 0.35,
          bottom: 0.35,
          left: 0.35,
          right: 0.35,
        },
      });

      fs.writeFileSync(filePath, pdfBuffer);
      return { ok: true, filePath };
    } catch (err) {
      return {
        ok: false,
        error: err && err.message ? err.message : 'Unable to generate PDF.',
      };
    }
  });
}

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: `AletheiaTeacher ${app.getVersion()}`,
    icon: path.join(__dirname, '..', 'resources', 'icon.png'),
    backgroundColor: '#E9EEF5',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });
  mainWindow = win;

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
  void win.loadFile(indexPath);
}

function setupTray() {
  try {
    const iconPath = path.join(__dirname, '..', 'resources', 'icon.png');
    const img = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
    appTray = new Tray(img);
    appTray.setToolTip(`AletheiaTeacher ${app.getVersion()}`);
    const menu = Menu.buildFromTemplate([
      {
        label: 'Show AletheiaTeacher',
        click: () => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.show();
            mainWindow.focus();
          }
        },
      },
      {
        label: 'Check for Updates',
        click: () => {
          if (autoUpdater) {
            autoUpdater.checkForUpdates().catch(() => {});
          }
        },
      },
      { type: 'separator' },
      { label: 'Quit', click: () => app.quit() },
    ]);
    appTray.setContextMenu(menu);
    appTray.on('click', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch {
    // Non-fatal if OS tray is unavailable
  }
}

app.whenReady().then(() => {
  registerIpc();
  createMainWindow();
  setupTray();
  setupAutoUpdater();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
