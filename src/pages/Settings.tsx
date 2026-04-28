import { useState, useEffect } from 'react';
import { useAppStore, getApi } from '../store';

export function Settings() {
  const { navigate, loadTemplates, loadReports } = useAppStore();
  const [dataPath, setDataPath] = useState('');
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    getApi().app.getDataPath().then(setDataPath);
  }, []);

  const handleChangeDir = async () => {
    if (changing) return;
    setChanging(true);
    try {
      const newPath = await getApi().app.pickDirectory();
      if (newPath && newPath !== dataPath) {
        setDataPath(newPath);
        // Reload data from the new directory
        loadTemplates();
        loadReports();
        alert('数据存储目录已切换为:\n' + newPath + '\n\n新目录已初始化，数据已刷新。原有数据不会自动迁移。');
      }
    } catch (e: any) {
      alert('选择目录失败: ' + e.message);
    } finally {
      setChanging(false);
    }
  };

  return (
    <div style={{ padding: 32, maxWidth: 700, margin: '0 auto' }} className="fade-in">
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>设置</h1>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>数据存储</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input className="input" value={dataPath} readOnly style={{ flex: 1 }} />
          <button
            className="btn btn-secondary"
            onClick={handleChangeDir}
            disabled={changing}
          >
            {changing ? '选择中...' : '浏览'}
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => dataPath && getApi().app.openInExplorer(dataPath)}
          >
            打开
          </button>
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
          报告和模板数据保存在此目录中。切换目录后数据将立即刷新，已有数据不会自动迁移。
        </p>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>关于</h3>
        <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 2 }}>
          <p><strong>ReportForge</strong> v1.0.0</p>
          <p>问题处理报告快速生成器</p>
          <p>基于 Electron + React + TypeScript</p>
        </div>
      </div>
    </div>
  );
}
