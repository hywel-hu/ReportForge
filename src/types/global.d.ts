interface ElectronAPI {
  template: {
    list: () => Promise<any[]>;
    get: (id: string) => Promise<any | null>;
    create: (data: any) => Promise<any>;
    update: (id: string, data: any) => Promise<any>;
    delete: (id: string) => Promise<boolean>;
  };
  report: {
    list: () => Promise<any[]>;
    get: (id: string) => Promise<any | null>;
    create: (templateId: string, title: string) => Promise<any>;
    update: (id: string, data: any) => Promise<any>;
    delete: (id: string) => Promise<boolean>;
  };
  exportReport: {
    report: (reportId: string, options: any) => Promise<string>;
  };
  media: {
    saveImage: (reportId: string, imageData: string, extension: string) => Promise<string>;
    deleteImage: (filePath: string) => Promise<boolean>;
    pickAttachment: (reportId: string) => Promise<{ name: string; path: string; size: number } | null>;
    deleteAttachment: (filePath: string) => Promise<boolean>;
  };
  app: {
    getDataPath: () => Promise<string>;
    pickDirectory: () => Promise<string | null>;
    openInExplorer: (filePath: string) => Promise<void>;
    openFile: (filePath: string) => Promise<void>;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
