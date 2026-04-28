import { create } from 'zustand';
import type { Template, Report, ReportStatus } from '../types';
import { defaultTemplates } from '../utils/seedData';

interface AppState {
  currentPage: string;
  currentPageParams: Record<string, string>;
  templates: Template[];
  currentTemplate: Template | null;
  reports: Report[];
  currentReport: Report | null;
  loading: boolean;

  navigate: (page: string, params?: Record<string, string>) => void;
  loadTemplates: () => Promise<void>;
  setCurrentTemplate: (template: Template | null) => void;
  saveTemplate: (template: Template) => Promise<void>;
  removeTemplate: (id: string) => Promise<void>;
  loadReports: () => Promise<void>;
  setCurrentReport: (report: Report | null) => void;
  createReport: (templateId: string, title: string) => Promise<Report>;
  saveReport: (report: Report) => Promise<void>;
  removeReport: (id: string) => Promise<void>;
  updateReportStatus: (id: string, status: ReportStatus) => Promise<void>;
}

// 内存fallback — 开发模式下无Electron环境时使用
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

// 预置模板数据注入内存
const now = new Date().toISOString();
const memoryStore = {
  templates: defaultTemplates.map((t) => ({ ...t, createdAt: now, updatedAt: now })) as Template[],
  reports: [] as Report[],
};

export function getApi() {
  if (window.electronAPI) return window.electronAPI;

  // Fallback: 内存模式
  return {
    template: {
      list: async () => memoryStore.templates,
      get: async (id: string) => memoryStore.templates.find((t) => t.id === id) || null,
      create: async (data: any) => {
        const t: Template = { ...data, id: generateId(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        memoryStore.templates.push(t);
        return t;
      },
      update: async (id: string, data: any) => {
        const idx = memoryStore.templates.findIndex((t) => t.id === id);
        if (idx >= 0) {
          memoryStore.templates[idx] = { ...memoryStore.templates[idx], ...data, updatedAt: new Date().toISOString() };
          return memoryStore.templates[idx];
        }
        return null;
      },
      delete: async (id: string) => {
        memoryStore.templates = memoryStore.templates.filter((t) => t.id !== id);
        return true;
      },
    },
    report: {
      list: async () => memoryStore.reports,
      get: async (id: string) => memoryStore.reports.find((r) => r.id === id) || null,
      create: async (templateId: string, title: string) => {
        const r: Report = { id: generateId(), templateId, title, status: 'draft', data: {}, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        memoryStore.reports.push(r);
        return r;
      },
      update: async (id: string, data: any) => {
        const idx = memoryStore.reports.findIndex((r) => r.id === id);
        if (idx >= 0) {
          memoryStore.reports[idx] = { ...memoryStore.reports[idx], ...data, updatedAt: new Date().toISOString() };
          return memoryStore.reports[idx];
        }
        return null;
      },
      delete: async (id: string) => {
        memoryStore.reports = memoryStore.reports.filter((r) => r.id !== id);
        return true;
      },
    },
    exportReport: {
      report: async (reportId: string, options: any) => {
        throw new Error('导出功能仅在Electron桌面环境中可用');
      },
    },
    media: {
      saveImage: async () => {
        throw new Error('图片保存功能仅在Electron桌面环境中可用');
      },
      deleteImage: async () => true,
      pickAttachment: async () => {
        throw new Error('附件上传功能仅在Electron桌面环境中可用');
      },
      deleteAttachment: async () => true,
    },
    app: {
      getDataPath: async () => '(开发模式 - 内存存储)',
      pickDirectory: async () => null,
      openInExplorer: async () => {},
      openFile: async () => {},
    },
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  currentPage: 'home',
  currentPageParams: {},
  templates: [],
  currentTemplate: null,
  reports: [],
  currentReport: null,
  loading: false,

  navigate: (page, params = {}) => {
    set({ currentPage: page, currentPageParams: params });
  },

  loadTemplates: async () => {
    set({ loading: true });
    try {
      const api = getApi();
      const templates = await api.template.list();
      set({ templates: templates || [], loading: false });
    } catch (e) {
      console.error('Failed to load templates:', e);
      set({ loading: false });
    }
  },

  setCurrentTemplate: (template) => set({ currentTemplate: template }),

  saveTemplate: async (template) => {
    try {
      const api = getApi();
      if (template.id && template.createdAt) {
        await api.template.update(template.id, template);
      } else {
        const created = await api.template.create(template);
        template.id = created.id;
      }
      await get().loadTemplates();
    } catch (e) {
      console.error('Failed to save template:', e);
    }
  },

  removeTemplate: async (id) => {
    try {
      const api = getApi();
      await api.template.delete(id);
      await get().loadTemplates();
    } catch (e) {
      console.error('Failed to remove template:', e);
    }
  },

  loadReports: async () => {
    set({ loading: true });
    try {
      const api = getApi();
      const reports = await api.report.list();
      set({ reports: reports || [], loading: false });
    } catch (e) {
      console.error('Failed to load reports:', e);
      set({ loading: false });
    }
  },

  setCurrentReport: (report) => set({ currentReport: report }),

  createReport: async (templateId, title) => {
    const api = getApi();
    const report = await api.report.create(templateId, title);
    await get().loadReports();
    return report;
  },

  saveReport: async (report) => {
    try {
      const api = getApi();
      await api.report.update(report.id, report);
      await get().loadReports();
    } catch (e) {
      console.error('Failed to save report:', e);
    }
  },

  removeReport: async (id) => {
    try {
      const api = getApi();
      await api.report.delete(id);
      await get().loadReports();
    } catch (e) {
      console.error('Failed to remove report:', e);
    }
  },

  updateReportStatus: async (id, status) => {
    try {
      const api = getApi();
      await api.report.update(id, { status });
      await get().loadReports();
    } catch (e) {
      console.error('Failed to update report status:', e);
    }
  },
}));
