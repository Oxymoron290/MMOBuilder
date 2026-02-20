import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { startSidecar, stopSidecar, updateSidecarState } from './sidecar';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  createWindow();
  try {
    const port = await startSidecar();
    console.log(`Sidecar started on port ${port}`);
  } catch (err) {
    console.error('Failed to start sidecar:', err);
  }
});

app.on('window-all-closed', () => {
  stopSidecar();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// IPC Handlers

ipcMain.handle('dialog:openFile', async (_event, filters?: { name: string; extensions: string[] }[]) => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile'],
    filters: filters || [{ name: 'Images', extensions: ['png'] }],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle('dialog:openJsonFile', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile'],
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle('dialog:saveFile', async (_event, defaultName?: string) => {
  const result = await dialog.showSaveDialog(mainWindow!, {
    defaultPath: defaultName,
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (result.canceled || !result.filePath) return null;
  return result.filePath;
});

ipcMain.handle('fs:readFile', async (_event, filePath: string) => {
  return fs.readFileSync(filePath, 'utf-8');
});

ipcMain.handle('fs:writeFile', async (_event, filePath: string, data: string) => {
  fs.writeFileSync(filePath, data, 'utf-8');
  return true;
});

ipcMain.handle('fs:readImageAsDataUrl', async (_event, filePath: string) => {
  const ext = path.extname(filePath).slice(1).toLowerCase();
  const mime = ext === 'png' ? 'image/png' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`;
  const buffer = fs.readFileSync(filePath);
  return `data:${mime};base64,${buffer.toString('base64')}`;
});

ipcMain.handle('fs:fileExists', async (_event, filePath: string) => {
  return fs.existsSync(filePath);
});

ipcMain.handle('fs:copyFile', async (_event, src: string, dest: string) => {
  fs.copyFileSync(src, dest);
  return true;
});

// Sidecar state sync
ipcMain.handle('sidecar:syncState', async (_event, projectJson: string, imagePath: string | null) => {
  try {
    const project = JSON.parse(projectJson);
    updateSidecarState({ project, imagePath });
  } catch {}
  return true;
});

// AI Settings

const settingsPath = path.join(app.getPath('userData'), 'ai-settings.json');

interface AISettings {
  provider: 'openai' | 'anthropic';
  apiKey: string;
  model: string;
}

function loadAISettings(): AISettings {
  try {
    if (fs.existsSync(settingsPath)) {
      return JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
    }
  } catch {}
  return { provider: 'openai', apiKey: '', model: '' };
}

function saveAISettings(settings: AISettings) {
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8');
}

ipcMain.handle('ai:getSettings', async () => {
  return loadAISettings();
});

ipcMain.handle('ai:saveSettings', async (_event, settings: AISettings) => {
  saveAISettings(settings);
  return true;
});

ipcMain.handle('ai:extractFrame', async (
  _event,
  imagePath: string,
  frameIndex: number,
  frameWidth: number,
  frameHeight: number,
  columns: number
) => {
  // Extract a single frame from the sprite map as base64 PNG
  // We'll use sharp-free approach: read full image, send to renderer for canvas extraction
  // Instead, we return the full image base64 + frame params and let renderer do extraction
  // OR we can use the native canvas in the main process via offscreen
  // Simplest: return the raw image buffer and frame params for the renderer to handle
  const buffer = fs.readFileSync(imagePath);
  return buffer.toString('base64');
});

ipcMain.handle('ai:analyzeFrame', async (
  _event,
  frameImageBase64: string,
  frameIndex: number,
  projectId: string,
  collectionName: string,
  category: string,
  existingItemsJson: string,
  currentFieldsJson: string
) => {
  const settings = loadAISettings();
  if (!settings.apiKey) {
    throw new Error('AI API key not configured. Open Settings to configure.');
  }

  // Dynamic import of the AI service (ESM in CJS context workaround)
  const { analyzeFrame } = require('./aiService');

  const existingItems = JSON.parse(existingItemsJson);
  const currentFields = JSON.parse(currentFieldsJson);
  const result = await analyzeFrame(
    { provider: settings.provider, apiKey: settings.apiKey, model: settings.model },
    { frameImageBase64, frameIndex, projectId, collectionName, category, existingItems, currentFields }
  );
  return result;
});
