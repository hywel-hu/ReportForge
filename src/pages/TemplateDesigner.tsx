import { useState, useEffect, useCallback, useRef } from 'react';
import { useAppStore } from '../store';
import type { Template, TemplateSection, TemplateField, FieldType, OptionItem } from '../types';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

const FIELD_TYPES: { type: FieldType; label: string; icon: string }[] = [
  { type: 'text', label: '单行文本', icon: '📝' },
  { type: 'textarea', label: '多行文本', icon: '📄' },
  { type: 'select', label: '下拉选择', icon: '📋' },
  { type: 'multiselect', label: '多选', icon: '☑️' },
  { type: 'date', label: '日期', icon: '📅' },
  { type: 'datetime', label: '日期时间', icon: '🕐' },
  { type: 'number', label: '数字', icon: '🔢' },
  { type: 'person', label: '人员', icon: '👤' },
  { type: 'richtext', label: '富文本', icon: '✏️' },
  { type: 'checklist', label: '检查清单', icon: '✅' },
  { type: 'file', label: '附件', icon: '📎' },
  { type: 'table', label: '表格', icon: '📊' },
];

interface Props {
  templateId?: string;
}

export function TemplateDesigner({ templateId }: Props) {
  const { templates, saveTemplate, navigate } = useAppStore();
  const [template, setTemplate] = useState<Template | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const [draggedFieldType, setDraggedFieldType] = useState<FieldType | null>(null);
  const initializedIdRef = useRef<string | null>(null);

  useEffect(() => {
    const initKey = templateId || '__new__';
    if (initializedIdRef.current === initKey) return;

    // 新模板
    if (!templateId) {
      initializedIdRef.current = initKey;
      const newTemplate: Template = {
        id: '',
        name: '',
        description: '',
        icon: '📋',
        category: 'custom',
        version: '1.0',
        sections: [
          {
            id: generateId(),
            title: '基本信息',
            layout: 'form',
            fields: [],
          },
        ],
        createdAt: '',
        updatedAt: '',
      };
      setTemplate(newTemplate);
      setActiveSectionId(newTemplate.sections[0].id);
      return;
    }
    // 编辑模板：需要等待 templates 加载完成
    const existing = templates?.find((t) => t.id === templateId);
    if (existing) {
      initializedIdRef.current = initKey;
      setTemplate({ ...existing });
      if (existing.sections.length > 0) {
        setActiveSectionId(existing.sections[0].id);
      }
    }
  }, [templateId, templates]);

  const updateTemplate = useCallback((updater: (t: Template) => Template) => {
    setTemplate((prev) => (prev ? updater(prev) : prev));
  }, []);

  const addSection = () => {
    updateTemplate((t) => {
      const section: TemplateSection = {
        id: generateId(),
        title: '新区块',
        layout: 'form',
        fields: [],
      };
      setActiveSectionId(section.id);
      return { ...t, sections: [...t.sections, section] };
    });
  };

  const removeSection = (sectionId: string) => {
    updateTemplate((t) => {
      const sections = t.sections.filter((s) => s.id !== sectionId);
      if (sections.length > 0 && activeSectionId === sectionId) {
        setActiveSectionId(sections[0].id);
      }
      return { ...t, sections };
    });
  };

  const updateSection = (sectionId: string, data: Partial<TemplateSection>) => {
    updateTemplate((t) => ({
      ...t,
      sections: t.sections.map((s) => (s.id === sectionId ? { ...s, ...data } : s)),
    }));
  };

  const addFieldToSection = (sectionId: string, fieldType: FieldType) => {
    const field: TemplateField = {
      id: generateId(),
      type: fieldType,
      label: FIELD_TYPES.find((f) => f.type === fieldType)?.label || '字段',
      required: false,
      layout: { width: 'full', order: 0 },
      ...(fieldType === 'select' || fieldType === 'multiselect'
        ? { options: [{ label: '选项1', value: 'opt1' }] }
        : {}),
    };
    updateTemplate((t) => ({
      ...t,
      sections: t.sections.map((s) =>
        s.id === sectionId ? { ...s, fields: [...s.fields, field] } : s
      ),
    }));
    setActiveFieldId(field.id);
  };

  const removeField = (sectionId: string, fieldId: string) => {
    updateTemplate((t) => ({
      ...t,
      sections: t.sections.map((s) =>
        s.id === sectionId ? { ...s, fields: s.fields.filter((f) => f.id !== fieldId) } : s
      ),
    }));
    if (activeFieldId === fieldId) setActiveFieldId(null);
  };

  const updateField = (sectionId: string, fieldId: string, data: Partial<TemplateField>) => {
    updateTemplate((t) => ({
      ...t,
      sections: t.sections.map((s) =>
        s.id === sectionId
          ? { ...s, fields: s.fields.map((f) => (f.id === fieldId ? { ...f, ...data } : f)) }
          : s
      ),
    }));
  };

  const moveField = (sectionId: string, fromIndex: number, toIndex: number) => {
    updateTemplate((t) => ({
      ...t,
      sections: t.sections.map((s) => {
        if (s.id !== sectionId) return s;
        const fields = [...s.fields];
        const [moved] = fields.splice(fromIndex, 1);
        fields.splice(toIndex, 0, moved);
        return { ...s, fields };
      }),
    }));
  };

  const handleSave = async () => {
    if (!template) return;
    if (!template.name.trim()) {
      alert('请输入模板名称');
      return;
    }
    await saveTemplate(template);
    navigate('templates');
  };

  if (!template) return null;

  const activeSection = template.sections.find((s) => s.id === activeSectionId);
  const activeField = activeSection?.fields.find((f) => f.id === activeFieldId);

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }} className="fade-in">
      {/* 左侧: 字段面板 */}
      <div
        style={{
          width: 200,
          minWidth: 200,
          borderRight: '1px solid var(--border)',
          background: 'white',
          overflowY: 'auto',
          padding: 16,
        }}
      >
        <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>
          字段类型
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {FIELD_TYPES.map((ft) => (
            <div
              key={ft.type}
              draggable
              onDragStart={() => setDraggedFieldType(ft.type)}
              onDragEnd={() => setDraggedFieldType(null)}
              onClick={() => activeSectionId && addFieldToSection(activeSectionId, ft.type)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 6,
                cursor: 'grab',
                fontSize: 13,
                border: '1px solid var(--border)',
                background: 'white',
                transition: 'all 0.1s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.background = 'var(--primary-light)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.background = 'white';
              }}
            >
              <span>{ft.icon}</span>
              <span>{ft.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 中间: 设计画布 */}
      <div style={{ flex: 1, overflowY: 'auto', background: 'var(--content-bg)', padding: 24 }}>
        {/* 模板基本信息 */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                模板名称 *
              </label>
              <input
                className="input"
                value={template.name}
                onChange={(e) => updateTemplate((t) => ({ ...t, name: e.target.value }))}
                placeholder="如：IT故障处理报告"
              />
            </div>
            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                图标
              </label>
              <input
                className="input"
                value={template.icon}
                onChange={(e) => updateTemplate((t) => ({ ...t, icon: e.target.value }))}
                placeholder="📋"
                style={{ width: 60, textAlign: 'center', fontSize: 20 }}
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                描述
              </label>
              <input
                className="input"
                value={template.description}
                onChange={(e) => updateTemplate((t) => ({ ...t, description: e.target.value }))}
                placeholder="模板用途简述"
              />
            </div>
            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                分类
              </label>
              <select
                className="input"
                value={template.category}
                onChange={(e) =>
                  updateTemplate((t) => ({ ...t, category: e.target.value as any }))
                }
              >
                <option value="it">IT运维</option>
                <option value="bug">缺陷追踪</option>
                <option value="service">客服工单</option>
                <option value="custom">自定义</option>
              </select>
            </div>
          </div>
        </div>

        {/* 区块标签 */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          {template.sections.map((section) => (
            <button
              key={section.id}
              onClick={() => {
                setActiveSectionId(section.id);
                setActiveFieldId(null);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: 6,
                fontSize: 13,
                fontWeight: 500,
                border: '1px solid',
                cursor: 'pointer',
                background: activeSectionId === section.id ? 'var(--primary)' : 'white',
                color: activeSectionId === section.id ? 'white' : 'var(--text-primary)',
                borderColor: activeSectionId === section.id ? 'var(--primary)' : 'var(--border)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {section.title}
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  if (template.sections.length > 1) removeSection(section.id);
                }}
                style={{
                  fontSize: 11,
                  opacity: 0.7,
                  cursor: template.sections.length > 1 ? 'pointer' : 'default',
                }}
              >
                ×
              </span>
            </button>
          ))}
          <button
            onClick={addSection}
            style={{
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 13,
              border: '1px dashed var(--border)',
              background: 'transparent',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
            }}
          >
            + 添加区块
          </button>
        </div>

        {/* 当前区块编辑 */}
        {activeSection && (
          <div className="card">
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
              <input
                className="input"
                value={activeSection.title}
                onChange={(e) => updateSection(activeSection.id, { title: e.target.value })}
                style={{ fontWeight: 600, fontSize: 16 }}
              />
              <select
                className="input"
                value={activeSection.layout}
                onChange={(e) =>
                  updateSection(activeSection.id, { layout: e.target.value as any })
                }
                style={{ width: 120 }}
              >
                <option value="form">表单模式</option>
                <option value="wizard">向导模式</option>
              </select>
            </div>

            {/* 字段拖放区 */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.currentTarget.style.background = '#f0f7ff';
              }}
              onDragLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.currentTarget.style.background = 'transparent';
                if (draggedFieldType) {
                  addFieldToSection(activeSection.id, draggedFieldType);
                  setDraggedFieldType(null);
                }
              }}
              style={{
                minHeight: 100,
                border: '2px dashed var(--border)',
                borderRadius: 8,
                padding: 12,
                transition: 'background 0.15s',
              }}
            >
              {activeSection.fields.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)' }}>
                  <p style={{ fontSize: 14 }}>从左侧拖拽字段到此处，或点击字段类型添加</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {activeSection.fields.map((field, idx) => (
                    <FieldItem
                      key={field.id}
                      field={field}
                      isActive={activeFieldId === field.id}
                      onClick={() => setActiveFieldId(field.id)}
                      onRemove={() => removeField(activeSection.id, field.id)}
                      onMoveUp={idx > 0 ? () => moveField(activeSection.id, idx, idx - 1) : undefined}
                      onMoveDown={idx < activeSection.fields.length - 1 ? () => moveField(activeSection.id, idx, idx + 1) : undefined}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 保存按钮 */}
        <div style={{ display: 'flex', gap: 12, marginTop: 24, justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={() => navigate('templates')}>
            取消
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            保存模板
          </button>
        </div>
      </div>

      {/* 右侧: 字段属性配置 */}
      {activeField && activeSection && (
        <FieldConfigPanel
          field={activeField}
          onChange={(data) => updateField(activeSection.id, activeField.id, data)}
          onClose={() => setActiveFieldId(null)}
        />
      )}
    </div>
  );
}

function FieldItem({
  field,
  isActive,
  onClick,
  onRemove,
  onMoveUp,
  onMoveDown,
}: {
  field: TemplateField;
  isActive: boolean;
  onClick: () => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}) {
  const typeInfo = FIELD_TYPES.find((f) => f.type === field.type);
  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 12px',
        borderRadius: 6,
        border: `1px solid ${isActive ? 'var(--primary)' : 'var(--border)'}`,
        background: isActive ? 'var(--primary-light)' : 'white',
        cursor: 'pointer',
        transition: 'all 0.1s',
      }}
    >
      <span style={{ fontSize: 16 }}>{typeInfo?.icon}</span>
      <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{field.label}</span>
      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{typeInfo?.label}</span>
      {field.required && (
        <span style={{ fontSize: 11, color: 'var(--danger)' }}>必填</span>
      )}
      <div style={{ display: 'flex', gap: 2, marginLeft: 8 }}>
        {onMoveUp && (
          <button onClick={(e) => { e.stopPropagation(); onMoveUp(); }} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px 4px', fontSize: 12 }}>↑</button>
        )}
        {onMoveDown && (
          <button onClick={(e) => { e.stopPropagation(); onMoveDown(); }} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px 4px', fontSize: 12 }}>↓</button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px 4px', fontSize: 14, color: 'var(--danger)' }}
        >
          ×
        </button>
      </div>
    </div>
  );
}

function FieldConfigPanel({
  field,
  onChange,
  onClose,
}: {
  field: TemplateField;
  onChange: (data: Partial<TemplateField>) => void;
  onClose: () => void;
}) {
  const [newOptionLabel, setNewOptionLabel] = useState('');

  useEffect(() => {
    setNewOptionLabel('');
  }, [field.id]);

  const addOption = () => {
    if (!newOptionLabel.trim()) return;
    const options = [...(field.options || []), { label: newOptionLabel, value: newOptionLabel.toLowerCase().replace(/\s+/g, '_') }];
    onChange({ options });
    setNewOptionLabel('');
  };

  const removeOption = (index: number) => {
    const options = (field.options || []).filter((_, i) => i !== index);
    onChange({ options });
  };

  return (
    <div
      style={{
        width: 280,
        minWidth: 280,
        borderLeft: '1px solid var(--border)',
        background: 'white',
        overflowY: 'auto',
        padding: 16,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600 }}>字段属性</h3>
        <button onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 16 }}>×</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
            标签名称
          </label>
          <input className="input" value={field.label} onChange={(e) => onChange({ label: e.target.value })} />
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
            占位提示
          </label>
          <input className="input" value={field.placeholder || ''} onChange={(e) => onChange({ placeholder: e.target.value })} placeholder="输入提示文字" />
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
            宽度
          </label>
          <select
            className="input"
            value={field.layout.width}
            onChange={(e) => onChange({ layout: { ...field.layout, width: e.target.value as any } })}
          >
            <option value="full">整行</option>
            <option value="half">半行</option>
            <option value="third">三分之一</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={field.required}
              onChange={(e) => onChange({ required: e.target.checked })}
            />
            <span style={{ fontSize: 13 }}>必填字段</span>
          </label>
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
            默认值
          </label>
          <input className="input" value={field.defaultValue || ''} onChange={(e) => onChange({ defaultValue: e.target.value })} />
        </div>

        {/* 选项管理(仅select/multiselect) */}
        {(field.type === 'select' || field.type === 'multiselect') && (
          <div>
            <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
              选项列表
            </label>
            {(field.options || []).map((opt, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 6, marginBottom: 4, alignItems: 'center' }}>
                <input className="input" value={opt.label} style={{ flex: 1, padding: '4px 8px', fontSize: 12 }} readOnly />
                <button onClick={() => removeOption(idx)} style={{ border: 'none', background: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 14 }}>×</button>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
              <input
                className="input"
                value={newOptionLabel}
                onChange={(e) => setNewOptionLabel(e.target.value)}
                placeholder="新选项"
                style={{ flex: 1, padding: '4px 8px', fontSize: 12 }}
                onKeyDown={(e) => e.key === 'Enter' && addOption()}
              />
              <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: 12 }} onClick={addOption}>
                +
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
