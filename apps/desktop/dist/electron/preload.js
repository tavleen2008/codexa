import { contextBridge } from 'electron';
contextBridge.exposeInMainWorld('codexa', {
    version: '0.1.0'
});
