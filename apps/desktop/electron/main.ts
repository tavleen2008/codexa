import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runMigrations } from '../src/database/migrate.js';
import {
  createProblem,
  getProblems,
  getProblemById,
  updateProblem,
  deleteProblem,
  getFavoriteProblems,
  setProblemFavorite,
  getRecentProblems
} from '../src/services/problem.service.js';
import { createSession, getOrCreateSession, getRecentSessions, getSessionStarterCode } from '../src/services/session.service.js';
import { getWorkspace } from '../src/services/workspace.service.js';
import { getSolution, saveSolution } from '../src/services/solution.service.js';
import { getNote, saveNote, getAllNotes } from '../src/services/notes.service.js';
import { runJava, runJavaAll } from '../src/services/judge.service.js';
import {
  createTestCase,
  deleteTestCase,
  getTestCases,
  updateTestCase
} from '../src/services/testCase.service.js';
import {
  createStructuredTestCase,
  getStructuredTestCases,
  getStructuredTestCase,
  updateStructuredTestCase,
  deleteStructuredTestCase
} from '../src/services/structuredTestCase.service.js';
import { getParserCache, setParserCache } from '../src/services/parserCache.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isDev = !app.isPackaged;

async function loadDevServerUrl(mainWindow: BrowserWindow): Promise<void> {
  const candidatePorts = [5173, 5174, 5175, 5176, 5177, 5178];

  for (const port of candidatePorts) {
    try {
      const testUrl = `http://127.0.0.1:${port}`;
      const response = await fetch(testUrl, { method: 'GET' });
      if (response.ok) {
        await mainWindow.loadURL(testUrl);
        return;
      }
    } catch {
      // Keep trying the next candidate port.
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  await mainWindow.loadURL('http://127.0.0.1:5173');
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    title: 'Codexa',
    width: 1440,
    height: 900,
    backgroundColor: '#000000',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (isDev) {
    void loadDevServerUrl(mainWindow);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    const levels = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
    console.log(`[renderer][${levels[level] || 'LOG'}] ${message} (${sourceId}:${line})`);
  });
}

app.whenReady().then(() => {
  // Register IPC Handlers
  ipcMain.handle('problem:create', (_, input) => createProblem(input));
  ipcMain.handle('problem:getAll', () => getProblems());
  ipcMain.handle('problem:getById', (_, id) => getProblemById(id));
  ipcMain.handle('problem:update', (_, id, input) => updateProblem(id, input));
  ipcMain.handle('problem:delete', (_, id) => deleteProblem(id));
  ipcMain.handle('problem:getFavorites', () => getFavoriteProblems());
  ipcMain.handle('problem:setFavorite', (_, id, isFavorite) => setProblemFavorite(id, isFavorite));
  ipcMain.handle('problem:getRecent', (_, limit) => getRecentProblems(limit));
  ipcMain.handle('system:openExternal', async (_, url: string) => {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Only HTTP(S) links can be opened.');
    await shell.openExternal(parsed.toString());
  });

  ipcMain.handle('session:create', (_, problemId, language) => createSession(problemId, language));
  ipcMain.handle('session:getRecent', (_, limit) => getRecentSessions(limit));
  ipcMain.handle('session:getOrCreate', (_, problemId, language) => getOrCreateSession(problemId, language));
  ipcMain.handle('session:getStarterCode', (_, sessionId) => getSessionStarterCode(sessionId));
  ipcMain.handle('workspace:open', (_, sessionId) => getWorkspace(sessionId));

  ipcMain.handle('solution:get', (_, sessionId) => getSolution(sessionId));
  ipcMain.handle('solution:save', (_, sessionId, code) => saveSolution(sessionId, code));
  ipcMain.handle('notes:get', (_, problemId) => getNote(problemId));
  ipcMain.handle('notes:save', (_, problemId, title, content) => saveNote(problemId, title, content));
  ipcMain.handle('notes:getAll', () => getAllNotes());

  ipcMain.handle('judge:run', (_, sessionId, testCaseId) => runJava(sessionId, testCaseId));
  ipcMain.handle('judge:runAll', (_, sessionId) => runJavaAll(sessionId));

  ipcMain.handle('testCase:create', (_, input) => createTestCase(input));
  ipcMain.handle('testCase:getAll', (_, problemId) => getTestCases(problemId));
  ipcMain.handle('testCase:update', (_, id, input) => updateTestCase(id, input));
  ipcMain.handle('testCase:delete', (_, id) => deleteTestCase(id));

  ipcMain.handle('structuredTestCase:create', (_, input) => createStructuredTestCase(input));
  ipcMain.handle('structuredTestCase:getAll', (_, problemId) => getStructuredTestCases(problemId));
  ipcMain.handle('structuredTestCase:get', (_, id) => getStructuredTestCase(id));
  ipcMain.handle('structuredTestCase:update', (_, id, input) => updateStructuredTestCase(id, input));
  ipcMain.handle('structuredTestCase:delete', (_, id) => deleteStructuredTestCase(id));

  ipcMain.handle('parserCache:get', (_, hash) => getParserCache(hash));
  ipcMain.handle('parserCache:set', (_, input) => setParserCache(input));

  // Apply any pending database migrations before opening the window.
  // This is synchronous and fast on subsequent launches (journal skips applied migrations).
  runMigrations();

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
