# MMO Builder — Copilot Instructions

## Project Overview
MMO Builder is an Electron desktop application for defining RPG item attributes on sprite map frames. It loads PNG sprite maps, displays them in a grid, and allows users to assign item metadata to individual frames, then exports the data as JSON.

## Tech Stack
- **Runtime**: Electron (main process in `electron/`, renderer in `src/`)
- **Frontend**: React 19 with TypeScript
- **Build**: Vite + electron-builder
- **Styling**: Plain CSS (no UI framework)

## Architecture
- `electron/main.ts` — Electron main process: window creation, IPC handlers for file dialogs and file I/O
- `electron/preload.ts` — contextBridge exposing `window.electronAPI` to the renderer
- `src/` — React renderer app
  - `src/types/index.ts` — TypeScript interfaces (`SpriteMapProject`, `ItemDefinition`, `ElectronAPI`)
  - `src/context/ProjectContext.tsx` — React context + useReducer for all project state
  - `src/components/` — UI components (SpriteMapLoader, SpriteGrid, FramePreview, ItemEditor, Toolbar)
  - `src/styles/app.css` — Global styles using CSS custom properties

## Coding Conventions
- Use **TypeScript** for all files (`.ts` / `.tsx`)
- Use **functional React components** with hooks (no class components)
- State management via `useReducer` + React context (no external state library)
- IPC communication: main process uses `ipcMain.handle()`, renderer uses `ipcRenderer.invoke()` via preload
- Keep **contextIsolation: true** and **nodeIntegration: false** — all Node.js access goes through the preload bridge
- CSS uses BEM-like class naming with CSS custom properties for theming
- File naming: PascalCase for components, camelCase for utilities

## Data Model
The export JSON structure uses a dynamic collection name:
```json
{
  "id": "axes_v1",
  "image": "/cdn/Axe_Items.png",
  "frameWidth": 64,
  "frameHeight": 64,
  "columns": 20,
  "<collectionName>": [{ "id": "...", "atlas": "...", "frameIndex": 0, ... }]
}
```

Item fields: `id`, `atlas`, `frameIndex`, `type`, `name`, `race`, `iclass`, `cost`, `effect`, `agil_req`, `str_req`, `dex_req`, `int_req`, `wis_req`, `con_req`, `cha_req`, `lvl_req`, `socket_count`

## Key Commands
- `npm run dev` — Start Vite dev server + Electron in development mode
- `npm run build` — Build for production (TypeScript compile + Vite build + electron-builder)
