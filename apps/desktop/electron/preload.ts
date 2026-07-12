const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('codexa', {
  version: '0.1.0',
  problem: {
    create: (input: any) => ipcRenderer.invoke('problem:create', input),
    getAll: () => ipcRenderer.invoke('problem:getAll'),
    getById: (id: number) => ipcRenderer.invoke('problem:getById', id),
    update: (id: number, input: any) => ipcRenderer.invoke('problem:update', id, input),
    delete: (id: number) => ipcRenderer.invoke('problem:delete', id)
  },
  session: {
    create: (problemId: number, language: string) => ipcRenderer.invoke('session:create', problemId, language)
  },
  workspace: {
    open: (sessionId: number) => ipcRenderer.invoke('workspace:open', sessionId)
  },
  solution: {
    get:  (sessionId: number)               => ipcRenderer.invoke('solution:get',  sessionId),
    save: (sessionId: number, code: string) => ipcRenderer.invoke('solution:save', sessionId, code),
  },
  judge: {
    run: (sessionId: number, testCaseId?: number) => ipcRenderer.invoke('judge:run', sessionId, testCaseId)
  },
  testCase: {
    create: (input: any) => ipcRenderer.invoke('testCase:create', input),
    getAll: (problemId: number) => ipcRenderer.invoke('testCase:getAll', problemId),
    update: (id: number, input: any) => ipcRenderer.invoke('testCase:update', id, input),
    delete: (id: number) => ipcRenderer.invoke('testCase:delete', id)
  }
});
