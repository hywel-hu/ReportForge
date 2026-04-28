// Shared types for Electron main process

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

export type ExportFormat = 'pdf' | 'docx' | 'html';

export interface ExportOptions {
  format: ExportFormat;
  includeHeader: boolean;
  includeFooter: boolean;
  includeTimestamp: boolean;
  filePath?: string;
}
