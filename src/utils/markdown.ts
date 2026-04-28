import { marked } from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({
  breaks: true,
  gfm: true,
});

export function toFileUrl(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/');
  const segments = normalized.split('/').map((s) => encodeURIComponent(s));
  return `local-file:///${segments.join('/')}`;
}

export function migrateRichTextValue(value: any): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'text' in value) {
    const rt = value as { text: string; images: { id: string; path: string; name: string }[] };
    let md = rt.text || '';
    if (rt.images && rt.images.length > 0) {
      md += '\n\n';
      rt.images.forEach((img, i) => {
        const imgPath = (img.path || '').replace(/\\/g, '/');
        md += `![${img.name || `图片${i + 1}`}](${imgPath})\n\n`;
      });
    }
    return md.trim();
  }
  return String(value);
}

export function renderMarkdown(md: string): string {
  if (!md) return '';
  const processed = md.replace(
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    (_, alt, src) => {
      if (src.startsWith('local-file://') || src.startsWith('file://') || src.startsWith('http://') || src.startsWith('https://')) {
        return `![${alt}](${src})`;
      }
      return `![${alt}](${toFileUrl(src)})`;
    }
  );
  const rawHtml = marked.parse(processed) as string;
  return DOMPurify.sanitize(rawHtml, {
    ADD_TAGS: ['img'],
    ADD_ATTR: ['src', 'alt'],
    ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|local-file):|[^a-z]|[a-z+.-]+(?:[^a-z]|$))/i,
  });
}
