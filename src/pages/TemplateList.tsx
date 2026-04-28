import { useAppStore } from '../store';

export function TemplateList() {
  const { templates, navigate, removeTemplate } = useAppStore();

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`确定要删除模板"${name}"吗？`)) {
      await removeTemplate(id);
    }
  };

  const categoryLabels: Record<string, string> = {
    it: 'IT运维',
    bug: '缺陷追踪',
    service: '客服工单',
    custom: '自定义',
  };

  return (
    <div style={{ padding: 32, maxWidth: 1200, margin: '0 auto' }} className="fade-in">
      {/* 标题栏 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>模板管理</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
            管理和设计报告模板
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('template-designer')}>
          + 新建模板
        </button>
      </div>

      {/* 模板网格 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
        {(templates || []).map((template) => (
          <div key={template.id} className="card" style={{ cursor: 'pointer' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 32 }}>{template.icon || '📋'}</span>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 600 }}>{template.name}</h3>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {template.description}
                  </p>
                </div>
              </div>
              <span
                style={{
                  fontSize: 11,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: 'var(--primary-light)',
                  color: 'var(--primary)',
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                }}
              >
                {categoryLabels[template.category] || template.category}
              </span>
            </div>

            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 12 }}>
              {template.sections.length} 个区块 · {template.sections.reduce((a, s) => a + s.fields.length, 0)} 个字段
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
              <button
                className="btn btn-secondary"
                style={{ padding: '4px 12px', fontSize: 12 }}
                onClick={() => navigate('template-designer', { id: template.id })}
              >
                编辑
              </button>
              <button
                className="btn btn-primary"
                style={{ padding: '4px 12px', fontSize: 12 }}
                onClick={() => navigate('report-editor', { templateId: template.id })}
              >
                新建报告
              </button>
              <button
                className="btn btn-danger"
                style={{ padding: '4px 12px', fontSize: 12 }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(template.id, template.name);
                }}
              >
                删除
              </button>
            </div>
          </div>
        ))}
      </div>

      {(!templates || templates.length === 0) && (
        <div className="card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-secondary)' }}>
          <p style={{ fontSize: 16, marginBottom: 16 }}>暂无模板</p>
          <button className="btn btn-primary" onClick={() => navigate('template-designer')}>
            创建第一个模板
          </button>
        </div>
      )}
    </div>
  );
}
