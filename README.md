# ReportForge

问题处理报告快速生成器 — Incident Handling Report Generator

一款桌面应用，用于通过可定制模板快速生成问题处理报告，支持导出为 PDF、DOCX、HTML。

## 功能特性

- 模板设计器，支持 12 种字段类型（文本、多行文本、单选、多选、日期、日期时间、数字、人员、文件、富文本、清单、表格）
- 三种区块布局模式：表单、向导、自由布局
- 基于模板创建报告并填写数据
- 导出为 PDF / DOCX / HTML
- 图片粘贴与附件管理
- 3 个内置预设模板（Bug 修复、IT 故障、服务工单）

## 技术栈

- Electron 41 + React 19 + Zustand 5
- TypeScript、Vite 8、Tailwind CSS 4
- electron-builder（Windows NSIS 安装程序）

## 环境要求

- Node.js >= 20
- npm >= 9
- Windows 10/11（当前仅支持 Windows）

## 开发

```bash
npm install
npm run dev          # 启动 Vite 开发服务器 + Electron
```

## 构建

```bash
npm run build        # 构建渲染器 + 编译 Electron TypeScript
npm run package      # 构建 + 打包为 Windows NSIS 安装程序
npm run typecheck    # 类型检查（渲染器 + Electron）
```

## 项目结构

```
src/           React 渲染器（页面、组件、状态管理、类型定义）
electron/      Electron 主进程（IPC 处理、服务层）
resources/     打包资源（图标、预设模板 JSON）
```

## 许可证

MIT
