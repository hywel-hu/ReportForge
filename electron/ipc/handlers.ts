import { ipcMain, shell, dialog, BrowserWindow } from 'electron';
import * as templateService from '../services/templateService';
import * as reportService from '../services/reportService';
import * as exportService from '../services/exportService';
import * as mediaService from '../services/mediaService';
import { getDataPath, setDataDir } from '../services/fileService';
import type { ExportOptions } from '../types';

export function registerIpcHandlers(): void {
  // 模板操作
  ipcMain.handle('template:list', () => templateService.listTemplates());
  ipcMain.handle('template:get', (_, id: string) => templateService.getTemplate(id));
  ipcMain.handle('template:create', (_, data) => templateService.createTemplate(data));
  ipcMain.handle('template:update', (_, id: string, data) => templateService.updateTemplate(id, data));
  ipcMain.handle('template:delete', (_, id: string) => templateService.deleteTemplate(id));

  // 报告操作
  ipcMain.handle('report:list', () => reportService.listReports());
  ipcMain.handle('report:get', (_, id: string) => reportService.getReport(id));
  ipcMain.handle('report:create', (_, templateId: string, title: string) =>
    reportService.createReport(templateId, title)
  );
  ipcMain.handle('report:update', (_, id: string, data) => reportService.updateReport(id, data));
  ipcMain.handle('report:delete', (_, id: string) => reportService.deleteReport(id));

  // 导出操作
  ipcMain.handle('export:report', (_, reportId: string, options: ExportOptions) =>
    exportService.exportReport(reportId, options)
  );

  // 图片操作
  ipcMain.handle('media:saveImage', (_, reportId: string, imageData: string, extension: string) =>
    mediaService.savePastedImage(reportId, imageData, extension)
  );
  ipcMain.handle('media:deleteImage', (_, filePath: string) =>
    mediaService.deleteImage(filePath)
  );

  // 附件操作
  ipcMain.handle('media:pickAttachment', (_, reportId: string) =>
    mediaService.pickAndSaveAttachment(reportId)
  );
  ipcMain.handle('media:deleteAttachment', (_, filePath: string) =>
    mediaService.deleteAttachment(filePath)
  );

  // 应用操作
  ipcMain.handle('app:getDataPath', () => getDataPath());
  ipcMain.handle('app:pickDirectory', async () => {
    const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    const result = await dialog.showOpenDialog(win, {
      title: '选择数据存储目录',
      properties: ['openDirectory', 'createDirectory'],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    const selectedPath = result.filePaths[0];
    // Verify directory is writable
    try {
      const fs = await import('fs');
      const testFile = require('path').join(selectedPath, '.reportforge_test');
      fs.writeFileSync(testFile, 'test');
      fs.unlinkSync(testFile);
    } catch {
      throw new Error('所选目录不可写入，请选择其他目录');
    }
    setDataDir(selectedPath);
    return selectedPath;
  });
  ipcMain.handle('app:openInExplorer', (_, filePath: string) => shell.showItemInFolder(filePath));
  ipcMain.handle('app:openFile', (_, filePath: string) => shell.openPath(filePath));
}
