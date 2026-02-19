# MMO Builder — Copilot Instructions

## Project Overview
MMO Builder is an Electron desktop application for defining RPG item attributes on sprite map frames. It loads PNG sprite maps, displays them in a grid, and allows users to assign item metadata to individual frames, then exports the data as JSON. It includes AI-powered auto-fill (OpenAI/Anthropic vision) and an MCP server for external AI client integration.

## Tech Stack
- **Runtime**: Electron (main process in `electron/`, renderer in `src/`)
- **Frontend**: React 19 with TypeScript
- **Build**: Vite + electron-builder
- **Styling**: Plain CSS (no UI framework)
- **AI**: OpenAI SDK + Anthropic SDK for vision-based item analysis
- **MCP**: `@modelcontextprotocol/sdk` for stdio-based MCP server

## Architecture
- `electron/main.ts` — Electron main process: window creation, IPC handlers for file dialogs, file I/O, AI analysis, and sidecar management
- `electron/preload.ts` — contextBridge exposing `window.electronAPI` to the renderer
- `electron/aiService.ts` — AI provider abstraction (OpenAI + Anthropic vision APIs)
- `electron/sidecar.ts` — Lightweight HTTP server (localhost, random port) for MCP server communication
- `src/` — React renderer app
  - `src/types/index.ts` — TypeScript interfaces (`SpriteMapProject`, `ItemDefinition`, `ElectronAPI`)
  - `src/context/ProjectContext.tsx` — React context + useReducer for all project state, auto-syncs to sidecar
  - `src/services/aiService.ts` — AI service (renderer-side reference, actual calls go through IPC)
  - `src/components/` — UI components (SpriteMapLoader, SpriteGrid, FramePreview, ItemEditor, Toolbar, Settings)
  - `src/styles/app.css` — Global styles using CSS custom properties
- `mcp-server/` — Standalone MCP server (stdio transport)
  - `mcp-server/index.ts` — Tools and resources for external AI clients, communicates with Electron via HTTP sidecar

## MCP Integration Architecture
```
External AI Client (Claude Desktop, etc.)
    ↕ stdio (MCP protocol)
MCP Server (mcp-server/index.ts)
    ↕ HTTP (localhost)
Electron Sidecar (electron/sidecar.ts)
    ↕ In-process
Electron Main (electron/main.ts)
    ↕ IPC
React Renderer (src/)
```

The sidecar writes a lockfile (`mcp-sidecar.lock`) to the app's userData directory so the MCP server can discover the port.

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
- `npm start` / `npm run dev` — Start Vite dev server + Electron in development mode
- `npm run build` — Build for production (TypeScript compile + Vite build + electron-builder)
- `npm run build:mcp` — Build the MCP server only
