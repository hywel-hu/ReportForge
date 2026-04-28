import { useState, useEffect, useCallback, useRef } from 'react';
import { useAppStore, getApi } from '../store';
import type { Template, Report, TemplateField, TemplateSection } from '../types';
import { renderMarkdown, toFileUrl, migrateRichTextValue } from '../utils/markdown';

interface Props {
  reportId?: string;
  templateId?: string;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export function ReportEditor({ reportId, templateId }: Props) {
  const { templates, reports, createReport, saveReport, navigate } = useAppStore();
  const [report, setReport] = useState<Report | null>(null);
  const [template, setTemplate] = useState<Template | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [editMode, setEditMode] = useState<'form' | 'wizard'>('form');
  const [saving, setSaving] = useState(false);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initializedIdRef = useRef<string | null>(null);

  useEffect(() => {
    const initKey = reportId || (templateId ? `new-${templateId}` : null);
    if (!initKey || initializedIdRef.current === initKey) return;

    // 新建报告：等 templates 加载后初始化一次
    if (!reportId && templateId) {
      const tmpl = templates?.find((t) => t.id === templateId);
      if (tmpl) {
        initializedIdRef.current = initKey;
        setTemplate(tmpl);
        setEditMode(tmpl.sections[0]?.layout === 'wizard' ? 'wizard' : 'form');
        const newReport: Report = {
          id: '',
          templateId: tmpl.id,
          title: `${tmpl.name} - ${new Date().toLocaleDateString('zh-CN')}`,
          status: 'draft',
          data: {},
          createdAt: '',
          updatedAt: '',
        };
        setReport(newReport);
      }
      return;
    }
    // 编辑报告：需要等待 reports 和 templates 加载
    if (reportId) {
      const existing = reports?.find((r) => r.id === reportId);
      if (existing) {
        initializedIdRef.current = initKey;
        setReport({ ...existing });
        const tmpl = templates?.find((t) => t.id === existing.templateId);
        if (tmpl) {
          setTemplate(tmpl);
          setEditMode(tmpl.sections[0]?.layout === 'wizard' ? 'wizard' : 'form');
        }
      }
    }
  }, [reportId, templateId, templates, reports]);

  const updateFieldValue = useCallback((sectionId: string, fieldId: string, value: any) => {
    setReport((prev) => {
      if (!prev) return prev;
      const key = `${sectionId}.${fieldId}`;
      return { ...prev, data: { ...prev.data, [key]: value } };
    });
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      handleSave();
    }, 2000);
  }, []);

  const handleSave = async () => {
    if (!report || !template) return;
    setSaving(true);
    try {
      if (report.id) {
        await saveReport(report);
      } else {
        const created = await createReport(template.id, report.title);
        setReport({ ...created, data: report.data, title: report.title });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    if (!report) return;
    const updated = { ...report, status: 'completed' as const };
    setReport(updated);
    await saveReport(updated);
    navigate('home');
  };

  const ensureReportId = async (): Promise<string> => {
    if (report?.id) return report.id;
    if (!template) return '';
    const created = await createReport(template.id, report?.title || '未命名报告');
    setReport({ ...created, data: report?.data || {}, title: report?.title || created.title });
    return created.id;
  };

  if (!report || !template) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
        <p>加载中...</p>
      </div>
    );
  }

  const visibleSections = editMode === 'wizard' ? [template.sections[currentStep]] : template.sections;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }} className="fade-in">
      {/* 顶部工具栏 */}
      <div
        style={{
          padding: '12px 24px',
          background: 'white',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            className="btn btn-secondary"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => navigate('home')}
          >
            ← 返回
          </button>
          <input
            className="input"
            value={report.title}
            onChange={(e) => setReport({ ...report, title: e.target.value })}
            style={{ fontWeight: 600, fontSize: 16, width: 300, border: 'none', borderBottom: '2px solid transparent' }}
            onFocus={(e) => (e.currentTarget.style.borderBottom = '2px solid var(--primary)')}
            onBlur={(e) => (e.currentTarget.style.borderBottom = '2px solid transparent')}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              display: 'flex',
              borderRadius: 6,
              border: '1px solid var(--border)',
              overflow: 'hidden',
            }}
          >
            <button
              onClick={() => setEditMode('form')}
              style={{
                padding: '6px 14px',
                fontSize: 12,
                border: 'none',
                cursor: 'pointer',
                background: editMode === 'form' ? 'var(--primary)' : 'white',
                color: editMode === 'form' ? 'white' : 'var(--text-primary)',
              }}
            >
              表单模式
            </button>
            <button
              onClick={() => setEditMode('wizard')}
              style={{
                padding: '6px 14px',
                fontSize: 12,
                border: 'none',
                cursor: 'pointer',
                background: editMode === 'wizard' ? 'var(--primary)' : 'white',
                color: editMode === 'wizard' ? 'white' : 'var(--text-primary)',
              }}
            >
              向导模式
            </button>
          </div>

          <span style={{ fontSize: 12, color: saving ? 'var(--warning)' : 'var(--success)' }}>
            {saving ? '保存中...' : '已保存'}
          </span>

          <button className="btn btn-primary" style={{ padding: '6px 16px', fontSize: 13 }} onClick={handleSave}>
            保存
          </button>
          <button className="btn btn-secondary" style={{ padding: '6px 16px', fontSize: 13 }} onClick={() => navigate('report-preview', { id: report.id })}>
            预览
          </button>
          <button
            className="btn"
            style={{ padding: '6px 16px', fontSize: 13, background: 'var(--success)', color: 'white' }}
            onClick={handleComplete}
          >
            完成
          </button>
        </div>
      </div>

      {/* 向导进度条 */}
      {editMode === 'wizard' && (
        <div style={{ padding: '12px 24px', background: '#f0f7ff', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            {template.sections.map((section, idx) => (
              <div key={section.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button
                  onClick={() => setCurrentStep(idx)}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 99,
                    fontSize: 12,
                    border: 'none',
                    cursor: 'pointer',
                    background: idx === currentStep ? 'var(--primary)' : idx < currentStep ? 'var(--success)' : 'var(--border)',
                    color: idx === currentStep || idx < currentStep ? 'white' : 'var(--text-secondary)',
                    fontWeight: 500,
                  }}
                >
                  {idx < currentStep ? '✓' : idx + 1}. {section.title}
                </button>
                {idx < template.sections.length - 1 && (
                  <div style={{ width: 20, height: 2, background: idx < currentStep ? 'var(--success)' : 'var(--border)' }} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 编辑区域 */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          {visibleSections.filter(Boolean).map((section) => (
            <SectionEditor
              key={section.id}
              section={section}
              data={report.data}
              reportId={report.id}
              ensureReportId={ensureReportId}
              onFieldChange={(fieldId, value) => updateFieldValue(section.id, fieldId, value)}
            />
          ))}

          {/* 向导模式导航按钮 */}
          {editMode === 'wizard' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, padding: '0 20px' }}>
              <button
                className="btn btn-secondary"
                disabled={currentStep === 0}
                onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
                style={{ opacity: currentStep === 0 ? 0.5 : 1 }}
              >
                ← 上一步
              </button>
              {currentStep < template.sections.length - 1 ? (
                <button className="btn btn-primary" onClick={() => setCurrentStep((s) => s + 1)}>
                  下一步 →
                </button>
              ) : (
                <button
                  className="btn"
                  style={{ background: 'var(--success)', color: 'white' }}
                  onClick={handleComplete}
                >
                  提交报告 ✓
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionEditor({
  section,
  data,
  reportId,
  ensureReportId,
  onFieldChange,
}: {
  section: TemplateSection;
  data: Record<string, any>;
  reportId: string;
  ensureReportId: () => Promise<string>;
  onFieldChange: (fieldId: string, value: any) => void;
}) {
  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <h2
        style={{
          fontSize: 17,
          fontWeight: 600,
          color: '#1e40af',
          borderBottom: '2px solid #3b82f6',
          paddingBottom: 8,
          marginBottom: 20,
        }}
      >
        {section.title}
      </h2>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {section.fields.map((field) => {
          const key = `${section.id}.${field.id}`;
          const value = data[key] ?? field.defaultValue ?? '';
          const width = field.layout.width === 'full' ? '100%' : field.layout.width === 'half' ? '48%' : '31%';

          return (
            <div key={field.id} style={{ width, minWidth: 200 }}>
              <label style={{ fontSize: 13, fontWeight: 500, display: 'block', marginBottom: 4, color: 'var(--text-primary)' }}>
                {field.label}
                {field.required && <span style={{ color: 'var(--danger)', marginLeft: 4 }}>*</span>}
              </label>
              <FieldInput
                field={field}
                value={value}
                reportId={reportId}
                ensureReportId={ensureReportId}
                onChange={(val) => onFieldChange(field.id, val)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ========== Markdown富文本编辑器 ========== */

const TOOLBAR_ITEMS = [
  { label: 'H1', prefix: '# ', suffix: '', tip: '一级标题' },
  { label: 'H2', prefix: '## ', suffix: '', tip: '二级标题' },
  { label: 'H3', prefix: '### ', suffix: '', tip: '三级标题' },
  { label: 'B', prefix: '**', suffix: '**', tip: '加粗' },
  { label: 'I', prefix: '*', suffix: '*', tip: '斜体' },
  { label: '~~', prefix: '~~', suffix: '~~', tip: '删除线' },
  { label: '•', prefix: '- ', suffix: '', tip: '无序列表' },
  { label: '1.', prefix: '1. ', suffix: '', tip: '有序列表' },
  { label: '[]', prefix: '- [ ] ', suffix: '', tip: '任务列表' },
  { label: '""', prefix: '> ', suffix: '', tip: '引用' },
  { label: '</>', prefix: '`', suffix: '`', tip: '行内代码' },
  { label: '```', prefix: '\n```\n', suffix: '\n```\n', tip: '代码块' },
  { label: '—', prefix: '\n---\n', suffix: '', tip: '分隔线' },
  { label: '🔗', prefix: '[', suffix: '](url)', tip: '链接' },
] as const;

function RichTextEditor({
  value,
  onChange,
  placeholder,
  reportId,
  ensureReportId,
}: {
  value: any;
  onChange: (val: string) => void;
  placeholder?: string;
  reportId: string;
  ensureReportId: () => Promise<string>;
}) {
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [dragOver, setDragOver] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mdValue = migrateRichTextValue(value);
  const valueRef = useRef(mdValue);
  valueRef.current = mdValue;

  const insertAtCursor = useCallback((prefix: string, suffix: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.focus();
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = mdValue.substring(start, end);
    const replacement = prefix + (selected || '文本') + suffix;
    const newValue = mdValue.substring(0, start) + replacement + mdValue.substring(end);
    onChange(newValue);
    requestAnimationFrame(() => {
      ta.selectionStart = start + prefix.length;
      ta.selectionEnd = start + prefix.length + (selected || '文本').length;
    });
  }, [mdValue, onChange]);

  const handlePaste = useCallback(async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const blob = item.getAsFile();
        if (!blob) continue;

        const extension = item.type.split('/')[1] || 'png';
        const reader = new FileReader();
        reader.onload = async () => {
          const base64 = (reader.result as string).split(',')[1];
          try {
            const rid = reportId || await ensureReportId();
            const savedPath = await getApi().media.saveImage(rid, base64, extension);
            const imgMd = `\n![粘贴图片](${savedPath.replace(/\\/g, '/')})\n`;
            const current = valueRef.current;
            onChange(current + imgMd);
          } catch (err) {
            console.error('保存图片失败:', err);
            alert('保存图片失败，请在桌面应用中使用此功能');
          }
        };
        reader.readAsDataURL(blob);
        return;
      }
    }
  }, [reportId, ensureReportId, onChange]);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;

    for (const file of Array.from(files)) {
      if (file.type.startsWith('image/')) {
        const extension = file.type.split('/')[1] || 'png';
        const reader = new FileReader();
        reader.onload = async () => {
          const base64 = (reader.result as string).split(',')[1];
          try {
            const rid = reportId || await ensureReportId();
            const savedPath = await getApi().media.saveImage(rid, base64, extension);
            const imgMd = `\n![${file.name}](${savedPath.replace(/\\/g, '/')})\n`;
            const current = valueRef.current;
            onChange(current + imgMd);
          } catch (err) {
            console.error('保存图片失败:', err);
          }
        };
        reader.readAsDataURL(file);
      }
    }
  }, [reportId, ensureReportId, onChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const newValue = mdValue.substring(0, start) + '  ' + mdValue.substring(end);
      onChange(newValue);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
    }
  }, [mdValue, onChange]);

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
      {/* 工具栏 */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        padding: '4px 8px',
        borderBottom: '1px solid var(--border)',
        background: '#f8fafc',
        flexWrap: 'wrap',
      }}>
        {TOOLBAR_ITEMS.map((item) => (
          <button
            key={item.label}
            onClick={() => insertAtCursor(item.prefix, item.suffix)}
            title={item.tip}
            style={{
              padding: '3px 7px',
              fontSize: 12,
              border: 'none',
              borderRadius: 4,
              cursor: 'pointer',
              background: 'transparent',
              color: 'var(--text-primary)',
              fontWeight: item.label === 'B' ? 700 : item.label === 'I' ? 400 : 500,
              fontFamily: 'monospace',
              minWidth: 24,
              textAlign: 'center' as const,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#e2e8f0')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            {item.label}
          </button>
        ))}
        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />
        {/* 模式切换 */}
        <div style={{ display: 'flex', borderRadius: 4, border: '1px solid var(--border)', overflow: 'hidden' }}>
          <button
            onClick={() => setMode('edit')}
            style={{
              padding: '3px 10px',
              fontSize: 11,
              border: 'none',
              cursor: 'pointer',
              background: mode === 'edit' ? 'var(--primary)' : 'white',
              color: mode === 'edit' ? 'white' : 'var(--text-secondary)',
            }}
          >
            编辑
          </button>
          <button
            onClick={() => setMode('preview')}
            style={{
              padding: '3px 10px',
              fontSize: 11,
              border: 'none',
              cursor: 'pointer',
              background: mode === 'preview' ? 'var(--primary)' : 'white',
              color: mode === 'preview' ? 'white' : 'var(--text-secondary)',
            }}
          >
            预览
          </button>
        </div>
      </div>

      {/* 编辑区域 */}
      {mode === 'edit' ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          style={{ position: 'relative' }}
        >
          <textarea
            ref={textareaRef}
            value={mdValue}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder || '支持 Markdown 语法，Ctrl+V 粘贴图片'}
            rows={8}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: 'none',
              fontSize: 14,
              fontFamily: 'monospace',
              lineHeight: 1.6,
              resize: 'vertical',
              outline: 'none',
              background: dragOver ? 'var(--primary-light)' : 'white',
              color: 'var(--text-primary)',
            }}
            onPaste={handlePaste}
            onKeyDown={handleKeyDown}
          />
          {dragOver && (
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(37, 99, 235, 0.08)',
              color: 'var(--primary)', fontSize: 14, fontWeight: 500,
              pointerEvents: 'none',
            }}>
              释放以插入图片
            </div>
          )}
        </div>
      ) : (
        <div
          className="markdown-preview"
          style={{ padding: '10px 12px', minHeight: 120, fontSize: 14, lineHeight: 1.7 }}
          dangerouslySetInnerHTML={{ __html: renderMarkdown(mdValue) }}
        />
      )}
    </div>
  );
}

/* ========== 附件上传组件 ========== */

interface AttachmentItem {
  id: string;
  name: string;
  path: string;
  size: number;
}

function AttachmentEditor({
  value,
  onChange,
  reportId,
  ensureReportId,
}: {
  value: any;
  onChange: (val: AttachmentItem[]) => void;
  reportId: string;
  ensureReportId: () => Promise<string>;
}) {
  const attachments: AttachmentItem[] = Array.isArray(value) ? value : [];

  const handleAdd = async () => {
    try {
      const rid = reportId || await ensureReportId();
      const result = await getApi().media.pickAttachment(rid);
      if (result) {
        onChange([...attachments, { id: generateId(), ...result }]);
      }
    } catch (err) {
      console.error('选择附件失败:', err);
      alert('选择附件失败，请在桌面应用中使用此功能');
    }
  };

  const handleRemove = async (attachment: AttachmentItem) => {
    try {
      await getApi().media.deleteAttachment(attachment.path);
    } catch { /* ignore */ }
    onChange(attachments.filter((a) => a.id !== attachment.id));
  };

  const handleOpen = async (filePath: string) => {
    try {
      await getApi().app.openFile(filePath);
    } catch {
      await getApi().app.openInExplorer(filePath);
    }
  };

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (name: string): string => {
    const ext = name.split('.').pop()?.toLowerCase() || '';
    const icons: Record<string, string> = {
      pdf: '📕', doc: '📘', docx: '📘', xls: '📗', xlsx: '📗',
      ppt: '📙', pptx: '📙', txt: '📄', csv: '📊', log: '📃',
      zip: '🗜️', rar: '🗜️', '7z': '🗜️',
      jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🖼️', svg: '🖼️', bmp: '🖼️',
    };
    return icons[ext] || '📎';
  };

  return (
    <div>
      {attachments.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
          {attachments.map((att) => (
            <div
              key={att.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                border: '1px solid var(--border)',
                borderRadius: 6,
                background: '#f8fafc',
              }}
            >
              <span style={{ fontSize: 20 }}>{getFileIcon(att.name)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{ fontSize: 13, fontWeight: 500, cursor: 'pointer', color: 'var(--primary)' }}
                  onClick={() => handleOpen(att.path)}
                  title="点击打开文件"
                >
                  {att.name}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{formatSize(att.size)}</div>
              </div>
              <button
                onClick={() => handleOpen(att.path)}
                style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 14, color: 'var(--primary)' }}
                title="打开文件"
              >
                🔍
              </button>
              <button
                onClick={() => handleRemove(att)}
                style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 14, color: 'var(--danger)' }}
                title="删除附件"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      <button className="btn btn-secondary" style={{ fontSize: 13 }} onClick={handleAdd}>
        📎 添加附件
      </button>
    </div>
  );
}

/* ========== 通用字段输入组件 ========== */

function FieldInput({
  field,
  value,
  reportId,
  ensureReportId,
  onChange,
}: {
  field: TemplateField;
  value: any;
  reportId: string;
  ensureReportId: () => Promise<string>;
  onChange: (value: any) => void;
}) {
  switch (field.type) {
    case 'text':
    case 'person':
      return (
        <input
          className="input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
        />
      );

    case 'textarea':
      return (
        <textarea
          className="input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          rows={4}
          style={{ resize: 'vertical' }}
        />
      );

    case 'richtext':
      return (
        <RichTextEditor
          value={value}
          onChange={onChange}
          placeholder={field.placeholder}
          reportId={reportId}
          ensureReportId={ensureReportId}
        />
      );

    case 'number':
      return (
        <input
          className="input"
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          placeholder={field.placeholder}
        />
      );

    case 'date':
      return (
        <input
          className="input"
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case 'datetime':
      return (
        <input
          className="input"
          type="datetime-local"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case 'select':
      return (
        <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">请选择</option>
          {(field.options || []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      );

    case 'multiselect':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {(field.options || []).map((opt) => {
            const selected: string[] = value || [];
            const checked = selected.includes(opt.value);
            return (
              <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    const updated = checked
                      ? selected.filter((v) => v !== opt.value)
                      : [...selected, opt.value];
                    onChange(updated);
                  }}
                />
                {opt.label}
              </label>
            );
          })}
        </div>
      );

    case 'checklist':
      const items: string[] = value || [];
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {items.map((item, idx) => (
            <div key={idx} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="checkbox" />
              <input
                className="input"
                value={item}
                onChange={(e) => {
                  const updated = [...items];
                  updated[idx] = e.target.value;
                  onChange(updated);
                }}
                style={{ flex: 1, padding: '4px 8px' }}
              />
              <button
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                style={{ border: 'none', background: 'none', color: 'var(--danger)', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>
          ))}
          <button
            className="btn btn-secondary"
            style={{ padding: '4px 10px', fontSize: 12, width: 'fit-content' }}
            onClick={() => onChange([...items, ''])}
          >
            + 添加项
          </button>
        </div>
      );

    case 'file':
      return (
        <AttachmentEditor
          value={value}
          onChange={(val) => onChange(val)}
          reportId={reportId}
          ensureReportId={ensureReportId}
        />
      );

    default:
      return (
        <input
          className="input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
        />
      );
  }
}
