import { useState, useEffect } from 'react';
import { useAppStore, getApi } from '../store';
import type { Template, Report, ExportFormat } from '../types';
import { toFileUrl, renderMarkdown, migrateRichTextValue } from '../utils/markdown';

interface Props {
  reportId?: string;
}

export function ReportPreview({ reportId }: Props) {
  const { reports, templates, navigate } = useAppStore();
  const [report, setReport] = useState<Report | null>(null);
  const [template, setTemplate] = useState<Template | null>(null);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('pdf');
  const [exporting, setExporting] = useState(false);
  const [exportPath, setExportPath] = useState('');

  useEffect(() => {
    if (reportId) {
      const r = reports?.find((rep) => rep.id === reportId);
      if (r) {
        setReport(r);
        const t = templates?.find((tmpl) => tmpl.id === r.templateId);
        if (t) setTemplate(t);
      }
    }
  }, [reportId, reports, templates]);

  const handleExport = async () => {
    if (!report) return;
    setExporting(true);
    try {
      const path = await getApi().exportReport.report(report.id, {
        format: exportFormat,
        includeHeader: true,
        includeFooter: true,
        includeTimestamp: true,
      });
      setExportPath(path);
    } catch (e: any) {
      alert(`导出失败: ${e.message}`);
    } finally {
      setExporting(false);
    }
  };

  if (!report || !template) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
        <p>未找到报告数据</p>
        <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('home')}>
          返回首页
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* 工具栏 */}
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
          <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => navigate('home')}>
            ← 返回
          </button>
          <h2 style={{ fontSize: 16, fontWeight: 600 }}>{report.title} - 预览</h2>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" style={{ fontSize: 13 }} onClick={() => navigate('report-editor', { id: report.id })}>
            编辑
          </button>
          <button className="btn btn-primary" style={{ fontSize: 13 }} onClick={() => setShowExportDialog(true)}>
            导出
          </button>
        </div>
      </div>

      {/* 预览内容 */}
      <div style={{ flex: 1, overflowY: 'auto', background: '#e2e8f0', padding: 24 }}>
        <div
          style={{
            maxWidth: 800,
            margin: '0 auto',
            background: 'white',
            padding: '40px 48px',
            boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
            borderRadius: 4,
          }}
        >
          {/* 报告标题 */}
          <div style={{ textAlign: 'center', marginBottom: 32, borderBottom: '3px solid #1e40af', paddingBottom: 16 }}>
            <h1 style={{ fontSize: 22, color: '#1e3a8a', margin: 0 }}>{report.title}</h1>
            <p style={{ color: '#6b7280', marginTop: 8, fontSize: 13 }}>
              生成时间: {new Date().toLocaleString('zh-CN')}
            </p>
          </div>

          {/* 各区块 */}
          {template.sections.map((section) => (
            <div key={section.id} style={{ marginBottom: 24 }}>
              <h2
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: '#1e40af',
                  borderBottom: '2px solid #3b82f6',
                  paddingBottom: 6,
                  marginBottom: 14,
                }}
              >
                {section.title}
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                {section.fields.map((field) => {
                  const key = `${section.id}.${field.id}`;
                  const value = report.data[key];
                  const width = field.layout.width === 'full' ? '100%' : field.layout.width === 'half' ? '48%' : '31%';

                  let content;
                  if (field.type === 'richtext') {
                    const mdText = !value ? '' : typeof value === 'string' ? value : migrateRichTextValue(value);
                    content = mdText ? (
                      <div
                        className="markdown-preview"
                        style={{ lineHeight: 1.7 }}
                        dangerouslySetInnerHTML={{ __html: renderMarkdown(mdText) }}
                      />
                    ) : <span style={{ color: '#9ca3af' }}>-</span>;
                  } else if (field.type === 'file' && Array.isArray(value)) {
                    const files = value as { name: string; size: number; path: string }[];
                    content = files.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {files.map((f, i) => (
                          <div key={i} style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span>📎</span>
                            <span style={{ color: '#2563eb', cursor: 'pointer', textDecoration: 'underline' }} onClick={() => getApi().app.openFile(f.path).catch(() => getApi().app.openInExplorer(f.path))}>{f.name}</span>
                            <span style={{ color: '#6b7280', fontSize: 11 }}>({(f.size / 1024).toFixed(1)} KB)</span>
                          </div>
                        ))}
                      </div>
                    ) : <span style={{ color: '#9ca3af' }}>无附件</span>;
                  } else if (Array.isArray(value)) {
                    content = value.filter(Boolean).join(', ') || '-';
                  } else {
                    content = String(value || '-');
                  }

                  return (
                    <div key={field.id} style={{ width, marginBottom: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 2 }}>{field.label}</div>
                      <div style={{ fontSize: 14, color: '#1f2937', padding: '6px 8px', background: '#f9fafb', borderRadius: 4, minHeight: 28 }}>
                        {typeof content === 'string' ? content : content}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* 页脚 */}
          <div
            style={{
              marginTop: 40,
              paddingTop: 16,
              borderTop: '1px solid #e5e7eb',
              textAlign: 'center',
              color: '#9ca3af',
              fontSize: 11,
            }}
          >
            ReportForge 生成 | {new Date().toLocaleString('zh-CN')}
          </div>
        </div>
      </div>

      {/* 导出对话框 */}
      {showExportDialog && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
          }}
          onClick={() => setShowExportDialog(false)}
        >
          <div
            className="card"
            style={{ width: 400, padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20 }}>导出报告</h3>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 13, fontWeight: 500, display: 'block', marginBottom: 8, color: 'var(--text-secondary)' }}>
                选择格式
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['pdf', 'docx', 'html'] as ExportFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setExportFormat(fmt)}
                    style={{
                      flex: 1,
                      padding: '12px 8px',
                      borderRadius: 8,
                      border: `2px solid ${exportFormat === fmt ? 'var(--primary)' : 'var(--border)'}`,
                      background: exportFormat === fmt ? 'var(--primary-light)' : 'white',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{ fontSize: 20, marginBottom: 4 }}>
                      {fmt === 'pdf' ? '📄' : fmt === 'docx' ? '📝' : '🌐'}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: exportFormat === fmt ? 'var(--primary)' : 'var(--text-primary)' }}>
                      {fmt.toUpperCase()}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {exportPath && (
              <div style={{ padding: 12, background: '#f0fdf4', borderRadius: 6, marginBottom: 16, fontSize: 13 }}>
                <span style={{ color: 'var(--success)' }}>导出成功！</span>
                <div style={{ color: 'var(--text-secondary)', fontSize: 12, marginTop: 4 }}>{exportPath}</div>
                <button
                  className="btn btn-secondary"
                  style={{ padding: '2px 8px', fontSize: 11, marginTop: 6 }}
                  onClick={() => getApi().app.openInExplorer(exportPath)}
                >
                  打开所在文件夹
                </button>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setShowExportDialog(false)}>
                关闭
              </button>
              <button className="btn btn-primary" onClick={handleExport} disabled={exporting}>
                {exporting ? '导出中...' : '导出'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}