import * as path from 'path';
import { readJsonFile, writeJsonFile, deleteFile, listJsonFiles, getTemplatesDir } from './fileService';
import type { Template } from '../types';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export function listTemplates(): Template[] {
  return listJsonFiles<Template>(getTemplatesDir());
}

export function getTemplate(id: string): Template | null {
  return readJsonFile<Template>(path.join(getTemplatesDir(), `${id}.json`));
}

export function createTemplate(data: Omit<Template, 'id' | 'createdAt' | 'updatedAt'>): Template {
  const now = new Date().toISOString();
  const template: Template = {
    ...data,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
  };
  writeJsonFile(path.join(getTemplatesDir(), `${template.id}.json`), template);
  return template;
}

export function updateTemplate(id: string, data: Partial<Template>): Template | null {
  const existing = getTemplate(id);
  if (!existing) return null;
  const updated: Template = {
    ...existing,
    ...data,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  writeJsonFile(path.join(getTemplatesDir(), `${id}.json`), updated);
  return updated;
}

export function deleteTemplate(id: string): boolean {
  return deleteFile(path.join(getTemplatesDir(), `${id}.json`));
}
