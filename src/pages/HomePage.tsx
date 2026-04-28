import { useEffect, useState } from 'react';
import { useAppStore } from '../store';
import type { Template, Report } from '../types';

export function HomePage() {
  const { templates, reports, navigate, loadTemplates, loadReports, removeReport } = useAppStore();
  const [recentReports, setRecentReports] = useState<Report[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<{ type: 'single' | 'batch'; id?: string } | null>(null);

  useEffect(() => {
    loadTemplates();
    loadReports();
  }, []);

  useEffect(() => {
    const sorted = [...(reports || [])].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    setRecentReports(sorted.slice(0, 5));
  }, [reports]);

  const draftCount = reports?.filter((r) => r.status === 'draft').length || 0;
  const completedCount = reports?.filter((r) => r.status === 'completed').length || 0;
  const draftReports = reports?.filter((r) => r.status === 'draft') || [];

  const handleNewReport = (template: Template) => {
    navigate('report-editor', { templateId: template.id });
  };

  const handleDeleteSingle = (id: string) => {
    setConfirmDelete({ type: 'single', id });
  };

  const handleDeleteBatch = () => {
    setConfirmDelete({ type: 'batch' });
  };

  const confirmDeleteAction = async () => {
    if (!confirmDelete) return;
    if (confirmDelete.type === 'single' && confirmDelete.id) {
      await removeReport(confirmDelete.id);
    } else if (confirmDelete.type === 'batch') {
      for (const r of draftReports) {
        await removeReport(r.id);
      }
    }
    setConfirmDelete(null);
  };

  return (
    <div style={{ padding: 32, maxWidth: 1200, margin: '0 auto' }} className="fade-in">
      {/* 顶部欢迎 */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-primary)' }}>
          欢迎使用 ReportForge
        </h1>
        <p style={{ fontSize: 15, color: 'var(--text-secondary)', marginTop: 8 }}>
          选择模板，快速生成专业的问题处理报告
        </p>
      </div>

      {/* 统计卡片 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--primary)' }}>{reports?.length || 0}</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>总报告数</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--warning)' }}>{draftCount}</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>草稿中</div>
          {draftCount > 0 && (
            <button
              className="btn btn-secondary"
              style={{ marginTop: 8, padding: '2px 10px', fontSize: 11, color: 'var(--danger)', borderColor: 'var(--danger)' }}
              onClick={handleDeleteBatch}
            >
              清除草稿
            </button>
          )}
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--success)' }}>{completedCount}</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>已完成</div>
        </div>
      </div>

      {/* 快速新建 */}
      <div style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16, color: 'var(--text-primary)' }}>
          快速新建报告
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
          {(templates || []).map((template) => (
            <div
              key={template.id}
              className="card"
              style={{ cursor: 'pointer', transition: 'all 0.15s' }}
              onClick={() => handleNewReport(template)}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(37,99,235,0.15)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <span style={{ fontSize: 28 }}>{template.icon || '📋'}</span>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 600 }}>{template.name}</h3>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{template.description}</p>
                </div>
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--primary)',
                  fontWeight: 500,
                  marginTop: 8,
                  textAlign: 'right',
                }}
              >
                新建报告 →
              </div>
            </div>
          ))}

          {/* 自定义模板入口 */}
          <div
            className="card"
            style={{
              cursor: 'pointer',
              border: '2px dashed var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 100,
              color: 'var(--text-secondary)',
            }}
            onClick={() => navigate('template-designer')}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--primary)';
              e.currentTarget.style.color = 'var(--primary)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border)';
              e.currentTarget.style.color = 'var(--text-secondary)';
            }}
          >
            <span style={{ fontSize: 14 }}>+ 设计新模板</span>
          </div>
        </div>
      </div>

      {/* 最近报告 */}
      {recentReports.length > 0 && (
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16, color: 'var(--text-primary)' }}>
            最近报告
          </h2>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>标题</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>状态</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>更新时间</th>
                  <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>操作</th>
                </tr>
              </thead>
              <tbody>
                {recentReports.map((report) => (
                  <tr key={report.id} style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ padding: '10px 16px', fontSize: 14 }}>{report.title}</td>
                    <td style={{ padding: '10px 16px' }}>
                      <StatusBadge status={report.status} />
                    </td>
                    <td style={{ padding: '10px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>
                      {new Date(report.updatedAt).toLocaleString('zh-CN')}
                    </td>
                    <td style={{ padding: '10px 16px', textAlign: 'right', display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '4px 12px', fontSize: 12 }}
                        onClick={() => navigate('report-editor', { id: report.id })}
                      >
                        编辑
                      </button>
                      {report.status === 'draft' && (
                        <button
                          className="btn btn-danger"
                          style={{ padding: '4px 12px', fontSize: 12 }}
                          onClick={() => handleDeleteSingle(report.id)}
                        >
                          删除
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 删除确认对话框 */}
      {confirmDelete && (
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
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="card"
            style={{ width: 380, padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>确认删除</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20 }}>
              {confirmDelete.type === 'single'
                ? '确定要删除这份草稿报告吗？此操作不可撤销。'
                : `确定要清除所有 ${draftCount} 份草稿报告吗？此操作不可撤销。`}
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setConfirmDelete(null)}>
                取消
              </button>
              <button className="btn btn-danger" onClick={confirmDeleteAction}>
                删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; color: string; bg: string }> = {
    draft: { label: '草稿', color: '#d97706', bg: '#fef3c7' },
    review: { label: '审核中', color: '#2563eb', bg: '#dbeafe' },
    completed: { label: '已完成', color: '#16a34a', bg: '#dcfce7' },
  };
  const c = config[status] || config.draft;
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 10px',
        borderRadius: 99,
        fontSize: 12,
        fontWeight: 500,
        color: c.color,
        background: c.bg,
      }}
    >
      {c.label}
    </span>
  );
}
