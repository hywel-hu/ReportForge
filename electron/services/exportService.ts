import * as path from 'path';
import { BrowserWindow } from 'electron';
import { getReport } from './reportService';
import { getTemplate } from './templateService';
import { getExportsDir, ensureDir } from './fileService';
import type { ExportOptions, Template, Report } from '../types';

function migrateRichTextValue(value: any): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'text' in value) {
    const rt = value as { text: string; images: { id: string; path: string; name: string }[] };
    let md = rt.text || '';
    if (rt.images && rt.images.length > 0) {
      md += '\n\n';
      rt.images.forEach((img: { id: string; path: string; name: string }, i: number) => {
        const imgPath = (img.path || '').replace(/\\/g, '/');
        md += `![${img.name || `图片${i + 1}`}](${imgPath})\n\n`;
      });
    }
    return md.trim();
  }
  return String(value);
}

function toFileUrl(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/');
  return normalized.startsWith('/') ? `file://${normalized}` : `file:///${normalized}`;
}

function resolveLocalFileUrl(src: string): string {
  if (src.startsWith('local-file:///')) {
    let p = src.replace('local-file:///', '');
    if (process.platform === 'win32' && p.startsWith('/') && !p.startsWith('//')) {
      p = p.substring(1);
    }
    return toFileUrl(decodeURIComponent(p));
  }
  if (src.startsWith('local-file://')) {
    const p = src.replace('local-file://', '');
    return toFileUrl(decodeURIComponent(p));
  }
  return src;
}

function toLocalFileUrl(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/');
  const segments = normalized.split('/').map((s) => encodeURIComponent(s));
  return `local-file:///${segments.join('/')}`;
}

function resolveToLocalFileUrl(src: string): string {
  if (src.startsWith('local-file://')) return src;
  if (src.startsWith('file://') || src.startsWith('http://') || src.startsWith('https://')) return src;
  return toLocalFileUrl(src);
}

async function renderMdToHtmlForPdf(md: string): Promise<string> {
  const { marked } = await import('marked');
  marked.setOptions({ breaks: true, gfm: true });
  const processed = md.replace(
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    (_, alt, src) => {
      return `![${alt}](${resolveToLocalFileUrl(src)})`;
    }
  );
  return marked.parse(processed) as string;
}

async function renderMdToHtml(md: string): Promise<string> {
  const { marked } = await import('marked');
  marked.setOptions({ breaks: true, gfm: true });
  const processed = md.replace(
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    (_, alt, src) => {
      const resolved = resolveLocalFileUrl(src);
      if (resolved.startsWith('file://') || resolved.startsWith('http://') || resolved.startsWith('https://')) {
        return `![${alt}](${resolved})`;
      }
      return `![${alt}](${toFileUrl(resolved)})`;
    }
  );
  return marked.parse(processed) as string;
}

async function embedImagesAsBase64(html: string): Promise<string> {
  const fs = await import('fs');
  return html.replace(/src="(file:\/\/[^"]+)"/g, (match, fileUrl) => {
    try {
      let filePath = fileUrl.replace('file:///', '');
      if (process.platform === 'win32' && filePath.startsWith('/')) {
        filePath = filePath.substring(1);
      }
      filePath = decodeURIComponent(filePath);
      if (fs.existsSync(filePath)) {
        const buf = fs.readFileSync(filePath);
        const ext = path.extname(filePath).toLowerCase().replace('.', '');
        const mimeMap: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp' };
        const mime = mimeMap[ext] || 'image/png';
        return `src="data:${mime};base64,${buf.toString('base64')}"`;
      }
    } catch { /* keep original */ }
    return match;
  });
}

function generateHtmlContent(template: Template, report: Report, options: ExportOptions, mdRenderer: (md: string) => Promise<string>): Promise<string> {
  return (async () => {
    const now = new Date().toLocaleString('zh-CN');
    let sectionsHtml = '';

    for (const section of template.sections) {
      let fieldsHtml = '';
      for (const field of section.fields) {
        const value = report.data[`${section.id}.${field.id}`] || '';

        let displayHtml: string;
        if (field.type === 'richtext') {
          const mdText = migrateRichTextValue(value);
          displayHtml = mdText ? await mdRenderer(mdText) : '-';
        } else if (Array.isArray(value)) {
          displayHtml = value.filter(Boolean).join(', ') || '-';
        } else {
          displayHtml = String(value || '-');
        }

        fieldsHtml += `
        <div class="field" style="margin-bottom: 12px;">
          <div class="field-label" style="font-weight: 600; color: #374151; margin-bottom: 4px;">${field.label}</div>
          <div class="field-value" style="color: #1f2937; padding: 8px; background: #f9fafb; border-radius: 4px; min-height: 24px;">${displayHtml}</div>
        </div>`;
      }

      sectionsHtml += `
      <div class="section" style="margin-bottom: 24px; page-break-inside: avoid;">
        <h2 style="font-size: 16px; font-weight: 600; color: #1e40af; border-bottom: 2px solid #3b82f6; padding-bottom: 8px; margin-bottom: 16px;">${section.title}</h2>
        ${fieldsHtml}
      </div>`;
    }

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>${report.title}</title>
  <style>
    @page { margin: 20mm; }
    body { font-family: -apple-system, "Microsoft YaHei", sans-serif; color: #1f2937; line-height: 1.6; }
    .field-value h1 { font-size: 1.4em; font-weight: 700; color: #1e3a8a; margin: 0.4em 0 0.2em; border-bottom: 2px solid #3b82f6; padding-bottom: 0.2em; }
    .field-value h2 { font-size: 1.2em; font-weight: 700; color: #1e40af; margin: 0.3em 0 0.15em; }
    .field-value h3 { font-size: 1.1em; font-weight: 600; color: #1d4ed8; margin: 0.2em 0 0.1em; }
    .field-value p { margin: 0.3em 0; }
    .field-value ul, .field-value ol { padding-left: 1.5em; margin: 0.2em 0; }
    .field-value blockquote { border-left: 3px solid #3b82f6; padding: 0.2em 0.6em; margin: 0.3em 0; background: #eff6ff; color: #374151; }
    .field-value code { background: #f1f5f9; padding: 0.1em 0.3em; border-radius: 3px; font-size: 0.9em; }
    .field-value pre { background: #1e293b; color: #e2e8f0; padding: 0.6em 0.8em; border-radius: 4px; overflow-x: auto; margin: 0.4em 0; }
    .field-value pre code { background: none; color: inherit; padding: 0; }
    .field-value img { max-width: 100%; border-radius: 4px; margin: 0.2em 0; }
    .field-value hr { border: none; border-top: 1px solid #e5e7eb; margin: 0.6em 0; }
    .field-value a { color: #2563eb; }
    .field-value table { border-collapse: collapse; width: 100%; margin: 0.4em 0; }
    .field-value th, .field-value td { border: 1px solid #d1d5db; padding: 0.3em 0.5em; text-align: left; }
    .field-value th { background: #f1f5f9; font-weight: 600; }
    .field-value del { color: #9ca3af; }
  </style>
</head>
<body>
  ${options.includeHeader ? `<div style="text-align: center; margin-bottom: 32px; border-bottom: 3px solid #1e40af; padding-bottom: 16px;">
    <h1 style="font-size: 24px; color: #1e3a8a; margin: 0;">${report.title}</h1>
    ${options.includeTimestamp ? `<p style="color: #6b7280; margin-top: 8px;">生成时间: ${now}</p>` : ''}
  </div>` : ''}
  ${sectionsHtml}
  ${options.includeFooter ? `<div style="margin-top: 40px; padding-top: 16px; border-top: 1px solid #e5e7eb; text-align: center; color: #9ca3af; font-size: 12px;">
    ReportForge 生成 | ${now}
  </div>` : ''}
</body>
</html>`;
  })();
}

export async function exportReport(reportId: string, options: ExportOptions): Promise<string> {
  const report = getReport(reportId);
  if (!report) throw new Error(`Report not found: ${reportId}`);

  const template = getTemplate(report.templateId);
  if (!template) throw new Error(`Template not found: ${report.templateId}`);

  const htmlContent = await generateHtmlContent(template, report, options, renderMdToHtml);
  ensureDir(getExportsDir());

  const baseName = report.title.replace(/[<>:"/\\|?*]/g, '_');

  if (options.format === 'html') {
    const embeddedHtml = await embedImagesAsBase64(htmlContent);
    const filePath = path.join(getExportsDir(), `${baseName}.html`);
    const { writeFileSync } = await import('fs');
    writeFileSync(filePath, embeddedHtml, 'utf-8');
    return filePath;
  }

  if (options.format === 'pdf') {
    const pdfHtml = await generateHtmlContent(template, report, options, renderMdToHtmlForPdf);
    const filePath = path.join(getExportsDir(), `${baseName}.pdf`);
    const win = new BrowserWindow({
      width: 800,
      height: 1100,
      show: false,
      webPreferences: { offscreen: {} },
    });
    await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(pdfHtml)}`);
    const pdfBuffer = await win.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
    });
    win.close();
    const { writeFileSync } = await import('fs');
    writeFileSync(filePath, pdfBuffer);
    return filePath;
  }

  if (options.format === 'docx') {
    return await exportDocx(template, report, options, baseName);
  }

  throw new Error(`Unsupported format: ${options.format}`);
}

function parseMdInline(md: string): Array<{ type: 'text' | 'bold' | 'italic' | 'strikethrough' | 'code' | 'link'; content: string; href?: string }> {
  const tokens: Array<{ type: 'text' | 'bold' | 'italic' | 'strikethrough' | 'code' | 'link'; content: string; href?: string }> = [];
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|~~(.+?)~~|`(.+?)`|\[([^\]]+)\]\(([^)]+)\))/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(md)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', content: md.slice(lastIndex, match.index) });
    }
    if (match[2]) tokens.push({ type: 'bold', content: match[2] });
    else if (match[3]) tokens.push({ type: 'italic', content: match[3] });
    else if (match[4]) tokens.push({ type: 'strikethrough', content: match[4] });
    else if (match[5]) tokens.push({ type: 'code', content: match[5] });
    else if (match[6]) tokens.push({ type: 'link', content: match[6], href: match[7] });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < md.length) {
    tokens.push({ type: 'text', content: md.slice(lastIndex) });
  }
  return tokens.length > 0 ? tokens : [{ type: 'text', content: md }];
}

function mdInlineToTextRuns(md: string, docxModule: any): any[] {
  const { TextRun } = docxModule;
  const tokens = parseMdInline(md);
  return tokens.map((t) => {
    const base: any = { text: t.content, size: 22, color: '1F2937' };
    switch (t.type) {
      case 'bold': base.bold = true; break;
      case 'italic': base.italics = true; break;
      case 'strikethrough': base.strike = true; break;
      case 'code': base.font = 'Consolas'; base.size = 20; break;
      case 'link': base.color = '2563EB'; base.underline = {}; break;
    }
    return new TextRun(base);
  });
}

async function parseMdToDocx(md: string, docxModule: any): Promise<any[]> {
  const { Paragraph, TextRun, HeadingLevel, AlignmentType, ImageRun, ExternalHyperlink, BorderStyle } = docxModule;
  const lines = md.split('\n');
  const elements: any[] = [];
  let inCodeBlock = false;
  let codeBlockLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith('```')) {
      if (inCodeBlock) {
        elements.push(new Paragraph({
          children: [new TextRun({ text: codeBlockLines.join('\n'), font: 'Consolas', size: 20, color: 'E2E8F0' })],
          spacing: { after: 100 },
          shading: { type: 'solid' as const, color: '1E293B' },
        }));
        codeBlockLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockLines.push(line);
      continue;
    }

    if (/^#{1,6}\s/.test(line)) {
      const level = line.match(/^(#{1,6})/)![1].length;
      const text = line.replace(/^#{1,6}\s+/, '');
      const headingMap: Record<number, any> = {
        1: HeadingLevel.HEADING_1,
        2: HeadingLevel.HEADING_2,
        3: HeadingLevel.HEADING_3,
      };
      elements.push(new Paragraph({
        children: mdInlineToTextRuns(text, docxModule),
        heading: headingMap[level] || HeadingLevel.HEADING_3,
        spacing: { before: 200, after: 80 },
      }));
      continue;
    }

    if (/^---\s*$/.test(line)) {
      elements.push(new Paragraph({
        children: [],
        border: { bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' } },
        spacing: { before: 100, after: 100 },
      }));
      continue;
    }

    if (/^>\s/.test(line)) {
      const text = line.replace(/^>\s*/, '');
      elements.push(new Paragraph({
        children: mdInlineToTextRuns(text, docxModule),
        indent: { left: 360 },
        border: { left: { style: BorderStyle.SINGLE, size: 6, color: '3B82F6' } },
        spacing: { before: 40, after: 40 },
        shading: { type: 'solid' as const, color: 'EFF6FF' },
      }));
      continue;
    }

    if (/^[-*]\s/.test(line)) {
      const text = line.replace(/^[-*]\s*/, '');
      elements.push(new Paragraph({
        children: [new TextRun({ text: '• ', size: 22 }), ...mdInlineToTextRuns(text, docxModule)],
        indent: { left: 360 },
        spacing: { before: 20, after: 20 },
      }));
      continue;
    }

    if (/^\d+\.\s/.test(line)) {
      const numMatch = line.match(/^(\d+)\.\s*/);
      const text = line.replace(/^\d+\.\s*/, '');
      elements.push(new Paragraph({
        children: [new TextRun({ text: `${numMatch![1]}. `, size: 22 }), ...mdInlineToTextRuns(text, docxModule)],
        indent: { left: 360 },
        spacing: { before: 20, after: 20 },
      }));
      continue;
    }

    if (/^!\[([^\]]*)\]\(([^)]+)\)/.test(line)) {
      const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)/)!;
      let imgPath = imgMatch[2];
      // Resolve local-file:// protocol to actual filesystem path
      if (imgPath.startsWith('local-file:///')) {
        imgPath = decodeURIComponent(imgPath.replace('local-file:///', ''));
        if (process.platform === 'win32' && imgPath.startsWith('/')) {
          imgPath = imgPath.substring(1);
        }
      } else if (imgPath.startsWith('local-file://')) {
        imgPath = decodeURIComponent(imgPath.replace('local-file://', ''));
      }
      imgPath = imgPath.replace(/\//g, path.sep);
      try {
        const fs = await import('fs');
        if (fs.existsSync(imgPath)) {
          const imgBuf = fs.readFileSync(imgPath);
          const ext = path.extname(imgPath).toLowerCase().replace('.', '');
          const formatMap: Record<string, string> = { png: 'png', jpg: 'jpg', jpeg: 'jpg', gif: 'gif', bmp: 'bmp', webp: 'webp' };
          const sizeOf = require('image-size');
          let width = 500;
          let height = 375;
          try {
            const dims = sizeOf(imgPath);
            if (dims.width && dims.height) {
              const maxW = 500;
              const scale = Math.min(1, maxW / dims.width);
              width = Math.round(dims.width * scale);
              height = Math.round(dims.height * scale);
            }
          } catch { /* use defaults */ }
          elements.push(new Paragraph({
            children: [new ImageRun({
              data: imgBuf,
              transformation: { width, height },
              type: (formatMap[ext] || 'png') as any,
            })],
            spacing: { before: 60, after: 60 },
          }));
        }
      } catch {
        elements.push(new Paragraph({
          children: [new TextRun({ text: `[图片: ${imgMatch[1] || imgMatch[2]}]`, color: '9CA3AF', size: 20, italics: true })],
          spacing: { before: 40, after: 40 },
        }));
      }
      continue;
    }

    if (line.trim() === '') {
      continue;
    }

    elements.push(new Paragraph({
      children: mdInlineToTextRuns(line, docxModule),
      spacing: { before: 30, after: 30 },
    }));
  }

  return elements;
}

async function exportDocx(
  template: Template,
  report: Report,
  options: ExportOptions,
  baseName: string
): Promise<string> {
  try {
    const docxModule = await import('docx');
    const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } = docxModule;
    const { writeFileSync } = await import('fs');

    const children: any[] = [];

    if (options.includeHeader) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: report.title, bold: true, size: 36, color: '1E3A8A' })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
        })
      );
      if (options.includeTimestamp) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `生成时间: ${new Date().toLocaleString('zh-CN')}`, color: '6B7280', size: 20 })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
          })
        );
      }
    }

    for (const section of template.sections) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: section.title, bold: true, size: 28, color: '1E40AF' })],
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 300, after: 100 },
          border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: '3B82F6' } },
        })
      );

      for (const field of section.fields) {
        const value = report.data[`${section.id}.${field.id}`] || '';

        children.push(
          new Paragraph({
            children: [new TextRun({ text: field.label, bold: true, size: 22 })],
            spacing: { before: 100, after: 40 },
          })
        );

        if (field.type === 'richtext') {
          const mdText = migrateRichTextValue(value);
          if (mdText) {
            const mdElements = await parseMdToDocx(mdText, docxModule);
            children.push(...mdElements);
          } else {
            children.push(new Paragraph({
              children: [new TextRun({ text: '-', size: 22, color: '1F2937' })],
              spacing: { after: 100 },
            }));
          }
        } else {
          const displayValue = Array.isArray(value) ? value.join(', ') : String(value || '-');
          children.push(
            new Paragraph({
              children: [new TextRun({ text: displayValue, size: 22, color: '1F2937' })],
              spacing: { after: 100 },
            })
          );
        }
      }
    }

    const doc = new Document({
      sections: [{ children }],
    });

    const buffer = await Packer.toBuffer(doc);
    const filePath = path.join(getExportsDir(), `${baseName}.docx`);
    writeFileSync(filePath, buffer);
    return filePath;
  } catch (error) {
    throw new Error(`Word导出需要安装docx依赖: npm install docx. 错误: ${error}`);
  }
}
