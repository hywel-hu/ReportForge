import React from 'react';
import { useAppStore } from '../../store';

const navItems = [
  { id: 'home', label: '首页', icon: '🏠' },
  { id: 'templates', label: '模板管理', icon: '📋' },
  { id: 'settings', label: '设置', icon: '⚙️' },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { currentPage, navigate } = useAppStore();

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw' }}>
      {/* 侧边栏 */}
      <aside
        style={{
          width: 220,
          minWidth: 220,
          background: 'var(--sidebar-bg)',
          color: 'var(--sidebar-text)',
          display: 'flex',
          flexDirection: 'column',
          userSelect: 'none',
        }}
      >
        {/* Logo区域 */}
        <div
          style={{
            padding: '20px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <h1
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: '#60a5fa',
              letterSpacing: 1,
            }}
          >
            ReportForge
          </h1>
          <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>问题处理报告生成器</p>
        </div>

        {/* 导航菜单 */}
        <nav style={{ flex: 1, padding: '8px 0' }}>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                padding: '10px 20px',
                border: 'none',
                background: currentPage === item.id ? 'rgba(59,130,246,0.2)' : 'transparent',
                color: currentPage === item.id ? '#60a5fa' : '#cbd5e1',
                fontSize: 14,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s',
                borderLeft: currentPage === item.id ? '3px solid #3b82f6' : '3px solid transparent',
              }}
              onMouseEnter={(e) => {
                if (currentPage !== item.id) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                }
              }}
              onMouseLeave={(e) => {
                if (currentPage !== item.id) {
                  e.currentTarget.style.background = 'transparent';
                }
              }}
            >
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* 底部版本信息 */}
        <div
          style={{
            padding: '12px 16px',
            borderTop: '1px solid rgba(255,255,255,0.1)',
            fontSize: 11,
            color: '#64748b',
          }}
        >
          v1.0.0
        </div>
      </aside>

      {/* 主内容区 */}
      <main
        style={{
          flex: 1,
          overflow: 'auto',
          background: 'var(--content-bg)',
        }}
      >
        {children}
      </main>
    </div>
  );
}
