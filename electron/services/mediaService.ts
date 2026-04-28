import * as fs from 'fs';
import * as path from 'path';
import { dialog, BrowserWindow } from 'electron';
import { getImagesDir, getAttachmentsDir, ensureDir } from './fileService';

const ALLOWED_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg']);

function sanitizeFilename(name: string): string {
  return name.replace(/[/\\:*?"<>|]/g, '_');
}

function isSubPath(parent: string, child: string): boolean {
  const resolved = path.resolve(child);
  const resolvedParent = path.resolve(parent);
  return resolved.startsWith(resolvedParent + path.sep) || resolved === resolvedParent;
}

export async function savePastedImage(
  reportId: string,
  imageData: string,
  extension: string
): Promise<string> {
  const safeId = sanitizeFilename(reportId);
  if (safeId !== reportId || reportId.includes('..')) {
    throw new Error('Invalid reportId');
  }
  if (!ALLOWED_EXTENSIONS.has(extension.toLowerCase())) {
    throw new Error('Invalid image extension');
  }

  const imagesDir = path.join(getImagesDir(), safeId);
  ensureDir(imagesDir);

  const filename = `img_${Date.now()}.${extension}`;
  const filePath = path.join(imagesDir, filename);

  const buffer = Buffer.from(imageData, 'base64');
  fs.writeFileSync(filePath, buffer);

  return filePath;
}

export async function pickAndSaveAttachment(
  reportId: string
): Promise<{ name: string; path: string; size: number } | null> {
  const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
  const result = await dialog.showOpenDialog(win, {
    title: '选择附件文件',
    properties: ['openFile'],
    filters: [
      { name: '所有文件', extensions: ['*'] },
      { name: '图片', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg'] },
      { name: '文档', extensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'log'] },
      { name: '压缩包', extensions: ['zip', 'rar', '7z', 'tar', 'gz'] },
    ],
  });

  if (result.canceled || result.filePaths.length === 0) return null;

  const safeId = sanitizeFilename(reportId);
  if (safeId !== reportId || reportId.includes('..')) {
    throw new Error('Invalid reportId');
  }

  const attachmentsDir = path.join(getAttachmentsDir(), safeId);
  ensureDir(attachmentsDir);

  const srcPath = result.filePaths[0];
  const filename = path.basename(srcPath);
  const destPath = path.join(attachmentsDir, filename);

  // 如果同名文件存在，加数字后缀
  let finalDestPath = destPath;
  let counter = 1;
  while (fs.existsSync(finalDestPath)) {
    const ext = path.extname(filename);
    const base = path.basename(filename, ext);
    finalDestPath = path.join(attachmentsDir, `${base}_${counter}${ext}`);
    counter++;
  }

  fs.copyFileSync(srcPath, finalDestPath);
  const stat = fs.statSync(finalDestPath);

  return {
    name: path.basename(finalDestPath),
    path: finalDestPath,
    size: stat.size,
  };
}

export function deleteAttachment(filePath: string): boolean {
  try {
    const resolved = path.resolve(filePath);
    if (!isSubPath(getAttachmentsDir(), resolved) && !isSubPath(getImagesDir(), resolved)) {
      throw new Error('Path outside allowed directories');
    }
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    return true;
  } catch {
    return false;
  }
}

export function deleteImage(filePath: string): boolean {
  return deleteAttachment(filePath);
}
