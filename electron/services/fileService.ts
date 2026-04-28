import { app } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

const DEFAULT_DATA_DIR = path.join(app.getPath('userData'), 'ReportForge');
const CONFIG_FILE = path.join(app.getPath('userData'), 'ReportForge', 'config.json');

let DATA_DIR = loadConfiguredDir();

function loadConfiguredDir(): string {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      if (config.dataDir && typeof config.dataDir === 'string') {
        return config.dataDir;
      }
    }
  } catch { /* use default */ }
  return DEFAULT_DATA_DIR;
}

function readConfig(): Record<string, any> {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    }
  } catch { /* ignore */ }
  return {};
}

function saveConfig(updates: Record<string, any>): void {
  ensureDir(path.dirname(CONFIG_FILE));
  const existing = readConfig();
  const merged = { ...existing, ...updates };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(merged, null, 2), 'utf-8');
}

export function getDataPath(): string {
  return DATA_DIR;
}

export function setDataDir(newDir: string): void {
  DATA_DIR = newDir;
  saveConfig({ dataDir: newDir });
  initDataDirectory();
}

export function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export function initDataDirectory(): void {
  const dirs = ['templates', 'reports', 'exports', 'attachments', 'images'];
  dirs.forEach((dir) => ensureDir(path.join(DATA_DIR, dir)));
  seedPresetTemplates();
}

function seedPresetTemplates(): void {
  const templatesDir = getTemplatesDir();
  // 检查是否已有预置模板
  const existing = fs.readdirSync(templatesDir).filter((f) => f.startsWith('preset-'));
  if (existing.length >= 3) return;

  // 开发模式从resources目录读取，生产模式从extraResources读取
  const presetDir = app.isPackaged
    ? path.join(process.resourcesPath, 'templates')
    : path.join(__dirname, '../../resources/templates');

  if (!fs.existsSync(presetDir)) return;

  const presetFiles = fs.readdirSync(presetDir).filter((f) => f.endsWith('.json'));
  for (const file of presetFiles) {
    const srcPath = path.join(presetDir, file);
    const destPath = path.join(templatesDir, file);
    if (!fs.existsSync(destPath)) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

export function readJsonFile<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}

export function writeJsonFile<T>(filePath: string, data: T): void {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export function deleteFile(filePath: string): boolean {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return true;
  } catch {
    return false;
  }
}

export function listJsonFiles<T>(dirPath: string): T[] {
  ensureDir(dirPath);
  const files = fs.readdirSync(dirPath).filter((f) => f.endsWith('.json'));
  return files
    .map((f) => readJsonFile<T>(path.join(dirPath, f)))
    .filter((item): item is T => item !== null);
}

export function getTemplatesDir(): string {
  return path.join(DATA_DIR, 'templates');
}

export function getReportsDir(): string {
  return path.join(DATA_DIR, 'reports');
}

export function getExportsDir(): string {
  return path.join(DATA_DIR, 'exports');
}

export function getImagesDir(): string {
  return path.join(DATA_DIR, 'images');
}

export function getAttachmentsDir(): string {
  return path.join(DATA_DIR, 'attachments');
}
