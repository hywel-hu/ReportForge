import { contextBridge, ipcRenderer } from 'electron';

const electronAPI = {
  template: {
    list: () => ipcRenderer.invoke('template:list'),
    get: (id: string) => ipcRenderer.invoke('template:get', id),
    create: (data: any) => ipcRenderer.invoke('template:create', data),
    update: (id: string, data: any) => ipcRenderer.invoke('template:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('template:delete', id),
  },

  report: {
    list: () => ipcRenderer.invoke('report:list'),
    get: (id: string) => ipcRenderer.invoke('report:get', id),
    create: (templateId: string, title: string) => ipcRenderer.invoke('report:create', templateId, title),
    update: (id: string, data: any) => ipcRenderer.invoke('report:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('report:delete', id),
  },

  exportReport: {
    report: (reportId: string, options: any) => ipcRenderer.invoke('export:report', reportId, options),
  },

  media: {
    saveImage: (reportId: string, imageData: string, extension: string) =>
      ipcRenderer.invoke('media:saveImage', reportId, imageData, extension),
    deleteImage: (filePath: string) =>
      ipcRenderer.invoke('media:deleteImage', filePath),
    pickAttachment: (reportId: string) =>
      ipcRenderer.invoke('media:pickAttachment', reportId),
    deleteAttachment: (filePath: string) =>
      ipcRenderer.invoke('media:deleteAttachment', filePath),
  },

  app: {
    getDataPath: () => ipcRenderer.invoke('app:getDataPath'),
    pickDirectory: () => ipcRenderer.invoke('app:pickDirectory'),
    openInExplorer: (filePath: string) => ipcRenderer.invoke('app:openInExplorer', filePath),
    openFile: (filePath: string) => ipcRenderer.invoke('app:openFile', filePath),
  },
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

export type ElectronAPI = typeof electronAPI;
