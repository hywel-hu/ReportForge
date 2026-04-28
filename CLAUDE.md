# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ReportForge is a Chinese-language Electron desktop app for generating incident handling reports. Users design templates with configurable field types, fill reports from those templates, and export to PDF/DOCX/HTML.

## Development Commands

```bash
npm run dev          # Start both Vite dev server (port 5173) and Electron
npm run build        # Build Vite renderer + compile Electron TypeScript
npm run package      # Build + package as Windows NSIS installer (electron-builder)
npm run typecheck    # Type-check both renderer and Electron code (no emit)
```

No test framework is configured. No linter is configured.

## Architecture

**Electron + React + Zustand** single-window desktop app with strict process isolation.

### Process Model

- **Main process** (`electron/`): Node.js services for file I/O, export, media handling. Uses `ipcMain.handle()` exclusively (no `send/on`).
- **Preload** (`electron/preload.ts`): `contextBridge.exposeInMainWorld` exposes `window.electronAPI` with 5 namespaces: `template`, `report`, `exportReport`, `media`, `app`.
- **Renderer** (`src/`): React SPA. Never accesses Node.js directly; all persistence goes through `window.electronAPI`.

### Renderer Structure

No React Router. Navigation is state-driven: Zustand store holds `currentPage` + `currentPageParams`, and `App.tsx` switches on it via `PageRouter`.

```
src/
  types/         Data model (Template, Report, FieldType, IpcChannels)
  store/         Zustand global store + getApi() bridge (Electron or memory fallback)
  pages/         6 pages: HomePage, TemplateList, TemplateDesigner, ReportEditor, ReportPreview, Settings
  components/    AppLayout (sidebar shell)
  hooks/         (empty, reserved)
  utils/         seedData.ts (3 preset templates), markdown.ts (marked + toFileUrl)
  styles/        Tailwind import + CSS custom properties + .btn/.input/.card classes
```

### Main Process Structure

```
electron/
  main.ts            Window creation, startup sequence
  preload.ts         Context bridge API
  types.ts           Shared type definitions
  ipc/handlers.ts    Registers all ipcMain.handle() listeners
  services/
    fileService.ts   Data directory init, JSON read/write, preset template seeding
    templateService.ts  Template CRUD (one JSON file per template)
    reportService.ts    Report CRUD (one JSON file per report)
    exportService.ts    HTML/PDF/DOCX export generation
    mediaService.ts     Image paste (base64→file) and attachment handling
```

### Data Flow

Components → `useAppStore()` actions → `getApi()` → `window.electronAPI` → IPC → main process services → filesystem.

In browser-only dev (no Electron), `getApi()` returns an in-memory fallback seeded with 3 preset templates. Export and media operations throw in this mode.

### Key Data Model

- **Template**: has `sections[]`, each section has `fields[]` with 12 field types (text, textarea, select, multiselect, date, datetime, number, person, file, richtext, checklist, table). Sections have a `layout` mode: `form`, `wizard`, or `freeform`.
- **Report**: `data` is a flat `Record<string, any>` keyed as `"sectionId.fieldId"`. Rich text values are `{ text, images[] }`, file fields are `{ id, name, path, size }[]`.
- Data is stored as individual JSON files under `<userData>/ReportForge/{templates,reports}/`.

### Build Outputs

- Vite builds the renderer to `dist/renderer/`
- TypeScript compiles Electron code to `dist/main/`
- electron-builder packages to `release/` as NSIS installer for Windows x64

## Conventions

- UI is entirely in Simplified Chinese
- Path alias: `@/` maps to `src/`, `@electron/` maps to `electron/`
- ID generation: `Date.now().toString(36) + Math.random().toString(36).substring(2, 9)`
- Security: `contextIsolation: true`, `nodeIntegration: false`; mediaService validates paths against traversal attacks

## Git & GitHub

- **Branch**: `main` is the default and protected branch. All changes must go through PR.
- **Commit messages**: Use Conventional Commits in English (`fix:`, `feat:`, `refactor:`, `docs:`, `chore:`). Include issue number when applicable (e.g., `fix: resolve #12 - export crash on empty report`).
- **PR target**: All PRs target `main`. Require CI pass before merge.
- **CI**: GitHub Actions runs typecheck + build on every push/PR to `main` (see `.github/workflows/ci.yml`).

## AI Automation Workflows

Two GitHub Actions workflows enable AI-driven bug fixing and feature iteration via Claude Code CLI. Both require `ANTHROPIC_API_KEY` secret to be configured in repository settings.

### AI Bug Fix (`.github/workflows/ai-bug-fix.yml`)

- **Trigger**: Issue labeled `ai-fix` + `bug` (double-label prevents accidental triggers)
- **Flow**: Claude Code reads issue → analyzes root cause → implements minimal fix → runs typecheck → creates PR on branch `ai-fix/issue-N`
- **Constraints**: `--max-turns 30`, `--allowedTools` limited to file ops + git + npm run + tsc + gh. No `npm install`, `rm`, or `curl`.
- **Safety**: All AI-generated PRs require human approval before merge.

### AI Iteration (`.github/workflows/ai-iterate.yml`)

- **Trigger**: Issue labeled `ai-iterate` + `feature`
- **Flow**: Same as bug fix but creates a **Draft PR** on branch `ai-feature/issue-N`, with `--max-turns 50`
- **Emphasis**: Follow existing code patterns; all UI text must be in Simplified Chinese

### Enabling AI Workflows

1. Obtain an Anthropic API Key from console.anthropic.com
2. Add `ANTHROPIC_API_KEY` to GitHub repository Secrets
3. Create labels: `ai-fix`, `ai-iterate`
4. Push workflow files to `.github/workflows/`
5. Test by creating an issue with appropriate labels

## Code Style

- UI text is always in Simplified Chinese
- Follow existing patterns in the codebase; do not introduce new abstractions unless clearly needed
- Keep changes minimal and focused — especially for bug fixes
- Do not add npm dependencies without explicit need
- Always run `npm run typecheck` after code changes to verify compilation
