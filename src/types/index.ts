// ===== 模板相关类型 =====

export type FieldType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'multiselect'
  | 'date'
  | 'datetime'
  | 'number'
  | 'person'
  | 'file'
  | 'richtext'
  | 'checklist'
  | 'table';

export interface OptionItem {
  label: string;
  value: string;
}

export interface ValidationRule {
  type: 'required' | 'maxLength' | 'minLength' | 'pattern';
  message: string;
  value?: any;
}

export interface FieldLayout {
  width: 'full' | 'half' | 'third';
  order: number;
}

export interface TemplateField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  defaultValue?: any;
  options?: OptionItem[];
  validation?: ValidationRule[];
  layout: FieldLayout;
}

export interface TemplateSection {
  id: string;
  title: string;
  layout: 'form' | 'wizard' | 'freeform';
  fields: TemplateField[];
}

export type TemplateCategory = 'it' | 'bug' | 'service' | 'custom';

export interface Template {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: TemplateCategory;
  version: string;
  sections: TemplateSection[];
  createdAt: string;
  updatedAt: string;
}

// ===== 报告相关类型 =====

export type ReportStatus = 'draft' | 'review' | 'completed';

export interface Report {
  id: string;
  templateId: string;
  title: string;
  status: ReportStatus;
  data: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

// ===== 导出类型 =====

export type ExportFormat = 'pdf' | 'docx' | 'html';

export interface ExportOptions {
  format: ExportFormat;
  includeHeader: boolean;
  includeFooter: boolean;
  includeTimestamp: boolean;
  filePath?: string;
}

// ===== IPC 通道类型 =====

export interface IpcChannels {
  // 模板操作
  'template:list': () => Template[];
  'template:get': (id: string) => Template | null;
  'template:create': (template: Omit<Template, 'id' | 'createdAt' | 'updatedAt'>) => Template;
  'template:update': (id: string, data: Partial<Template>) => Template;
  'template:delete': (id: string) => boolean;

  // 报告操作
  'report:list': () => Report[];
  'report:get': (id: string) => Report | null;
  'report:create': (templateId: string, title: string) => Report;
  'report:update': (id: string, data: Partial<Report>) => Report;
  'report:delete': (id: string) => boolean;

  // 导出操作
  'export:report': (reportId: string, options: ExportOptions) => string;

  // 应用操作
  'app:getDataPath': () => string;
  'app:openInExplorer': (path: string) => void;
}
