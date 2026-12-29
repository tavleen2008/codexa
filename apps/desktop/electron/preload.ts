const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('codexa', {
  version: '0.1.0',
  problem: {
    create: (input: any) => ipcRenderer.invoke('problem:create', input),
    getAll: () => ipcRenderer.invoke('problem:getAll'),
    getById: (id: number) => ipcRenderer.invoke('problem:getById', id),
    update: (id: number, input: any) => ipcRenderer.invoke('problem:update', id, input),
    delete: (id: number) => ipcRenderer.invoke('problem:delete', id),
    getFavorites: () => ipcRenderer.invoke('problem:getFavorites'),
    setFavorite: (id: number, isFavorite: boolean) => ipcRenderer.invoke('problem:setFavorite', id, isFavorite),
    getRecent: (limit: number) => ipcRenderer.invoke('problem:getRecent', limit)
  },
  session: {
    create: (problemId: number, language: string) => ipcRenderer.invoke('session:create', problemId, language),
    getRecent: (limit: number) => ipcRenderer.invoke('session:getRecent', limit),
    getOrCreate: (problemId: number, language: string) => ipcRenderer.invoke('session:getOrCreate', problemId, language),
    getStarterCode: (sessionId: number) => ipcRenderer.invoke('session:getStarterCode', sessionId),
  },
  workspace: {
    open: (sessionId: number) => ipcRenderer.invoke('workspace:open', sessionId)
  },
  solution: {
    get: (sessionId: number) => ipcRenderer.invoke('solution:get', sessionId),
    save: (sessionId: number, code: string) => ipcRenderer.invoke('solution:save', sessionId, code),
  },
  notes: {
    get: (problemId: number) => ipcRenderer.invoke('notes:get', problemId),
    save: (problemId: number, title: string, content: string) => ipcRenderer.invoke('notes:save', problemId, title, content),
    getAll: () => ipcRenderer.invoke('notes:getAll'),
  },
  judge: {
    run: (sessionId: number, testCaseId?: number) => ipcRenderer.invoke('judge:run', sessionId, testCaseId),
    runAll: (sessionId: number) => ipcRenderer.invoke('judge:runAll', sessionId)
  },
  testCase: {
    create: (input: any) => ipcRenderer.invoke('testCase:create', input),
    getAll: (problemId: number) => ipcRenderer.invoke('testCase:getAll', problemId),
    update: (id: number, input: any) => ipcRenderer.invoke('testCase:update', id, input),
    delete: (id: number) => ipcRenderer.invoke('testCase:delete', id)
  },
  structuredTestCase: {
    create: (input: any) => ipcRenderer.invoke('structuredTestCase:create', input),
    getAll: (problemId: number) => ipcRenderer.invoke('structuredTestCase:getAll', problemId),
    get: (id: number) => ipcRenderer.invoke('structuredTestCase:get', id),
    update: (id: number, input: any) => ipcRenderer.invoke('structuredTestCase:update', id, input),
    delete: (id: number) => ipcRenderer.invoke('structuredTestCase:delete', id),
  },
  parserCache: {
    get: (hash: string) => ipcRenderer.invoke('parserCache:get', hash),
    set: (input: any) => ipcRenderer.invoke('parserCache:set', input)
  },
  system: {
    openExternal: (url: string) => ipcRenderer.invoke('system:openExternal', url)
  }
});
