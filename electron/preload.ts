import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  openFileDialog: (filters?: { name: string; extensions: string[] }[]) =>
    ipcRenderer.invoke('dialog:openFile', filters),
  openJsonFileDialog: () =>
    ipcRenderer.invoke('dialog:openJsonFile'),
  saveFileDialog: (defaultName?: string) =>
    ipcRenderer.invoke('dialog:saveFile', defaultName),
  readFile: (filePath: string) =>
    ipcRenderer.invoke('fs:readFile', filePath),
  writeFile: (filePath: string, data: string) =>
    ipcRenderer.invoke('fs:writeFile', filePath, data),
  readImageAsDataUrl: (filePath: string) =>
    ipcRenderer.invoke('fs:readImageAsDataUrl', filePath),
  fileExists: (filePath: string) =>
    ipcRenderer.invoke('fs:fileExists', filePath),
  copyFile: (src: string, dest: string) =>
    ipcRenderer.invoke('fs:copyFile', src, dest),

  // AI
  getAISettings: () =>
    ipcRenderer.invoke('ai:getSettings'),
  saveAISettings: (settings: { provider: string; apiKey: string; model: string }) =>
    ipcRenderer.invoke('ai:saveSettings', settings),
  analyzeFrame: (
    frameImageBase64: string,
    frameIndex: number,
    projectId: string,
    collectionName: string,
    category: string,
    existingItemsJson: string,
    currentFieldsJson: string
  ) => ipcRenderer.invoke('ai:analyzeFrame', frameImageBase64, frameIndex, projectId, collectionName, category, existingItemsJson, currentFieldsJson),

  // Sidecar state sync
  syncSidecarState: (projectJson: string, imagePath: string | null) =>
    ipcRenderer.invoke('sidecar:syncState', projectJson, imagePath),
});
