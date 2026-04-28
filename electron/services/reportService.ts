import * as path from 'path';
import { readJsonFile, writeJsonFile, deleteFile, listJsonFiles, getReportsDir } from './fileService';
import type { Report } from '../types';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export function listReports(): Report[] {
  return listJsonFiles<Report>(getReportsDir());
}

export function getReport(id: string): Report | null {
  return readJsonFile<Report>(path.join(getReportsDir(), `${id}.json`));
}

export function createReport(templateId: string, title: string): Report {
  const now = new Date().toISOString();
  const report: Report = {
    id: generateId(),
    templateId,
    title,
    status: 'draft',
    data: {},
    createdAt: now,
    updatedAt: now,
  };
  writeJsonFile(path.join(getReportsDir(), `${report.id}.json`), report);
  return report;
}

export function updateReport(id: string, data: Partial<Report>): Report | null {
  const existing = getReport(id);
  if (!existing) return null;
  const updated: Report = {
    ...existing,
    ...data,
    id: existing.id,
    templateId: existing.templateId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  if (data.status === 'completed' && !existing.completedAt) {
    updated.completedAt = new Date().toISOString();
  }
  writeJsonFile(path.join(getReportsDir(), `${id}.json`), updated);
  return updated;
}

export function deleteReport(id: string): boolean {
  return deleteFile(path.join(getReportsDir(), `${id}.json`));
}
