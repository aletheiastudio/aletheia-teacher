const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('aletheiaUpdater', {
  getStatus: () => ipcRenderer.invoke('aletheia-updater:get-status'),
  checkForUpdates: () => ipcRenderer.invoke('aletheia-updater:check'),
  downloadUpdate: () => ipcRenderer.invoke('aletheia-updater:download'),
  quitAndInstall: () => ipcRenderer.invoke('aletheia-updater:quit-and-install'),
  onStatusChange: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('aletheia-updater:status', listener);
    return () => ipcRenderer.removeListener('aletheia-updater:status', listener);
  },
});

contextBridge.exposeInMainWorld('aletheiaPrint', {
  savePdf: (options) => ipcRenderer.invoke('aletheia-print:save-pdf', options),
});
