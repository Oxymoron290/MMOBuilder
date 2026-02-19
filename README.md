# MMO Builder

An Electron desktop application for defining RPG item attributes on sprite map frames. Load PNG sprite maps (weapons, armor, enemies), define grid parameters, visually iterate over frames, and assign item metadata — then export as JSON.

## Features

- **Sprite Map Loading** — Load PNG sprite maps and configure frame width, height, and column count
- **Visual Frame Grid** — Canvas-based clickable grid with hover tooltips and selection highlighting
- **Item Editor** — Full attribute editor for each frame (id, name, type, stats, requirements, etc.)
- **AI Auto-fill** — Use OpenAI or Anthropic vision models to suggest item attributes based on visual appearance
- **MCP Server** — Expose project data to external AI clients (Claude Desktop, Copilot, etc.)
- **JSON Export** — Save item definitions to any location in the expected game format

## Getting Started

```bash
npm install
npm start
```

## AI Configuration

1. Click the ⚙️ button in the toolbar
2. Select your AI provider (OpenAI or Anthropic)
3. Enter your API key
4. Select a frame and click "✨ Auto-fill with AI"

Or copy `.env.example` to `.env` and configure there.

## MCP Server Setup

The app includes an MCP server that external AI tools can connect to. While the app is running:

1. Build the MCP server: `npm run build:mcp`
2. Add to your MCP client config (e.g., Claude Desktop):

```json
{
  "mcpServers": {
    "mmo-builder": {
      "command": "node",
      "args": ["dist-mcp/index.js"],
      "cwd": "/path/to/MMOBuilder"
    }
  }
}
```

### Available MCP Tools
- `get_project_state` — Current project configuration
- `get_all_items` — All defined items
- `get_frame_image` — Extract a specific frame as an image
- `suggest_attributes` — Get frame image + context for AI analysis
- `update_item` — Write item attributes back to the running project

## Example Output

```json
{
  "id": "axes_v1",
  "image": "/cdn/Axe_Items.png",
  "frameWidth": 64,
  "frameHeight": 64,
  "columns": 20,
  "axes": [
    {
      "id": "battle_axe_gold",
      "atlas": "axes_v1",
      "frameIndex": 73,
      "type": "",
      "name": "",
      "race": "",
      "iclass": "",
      "cost": "",
      "effect": "",
      "agil_req": "",
      "str_req": "",
      "dex_req": "",
      "int_req": "",
      "wis_req": "",
      "con_req": "",
      "cha_req": "",
      "lvl_req": "",
      "socket_count": ""
    }
  ]
}
```

## Tech Stack

- **Electron** + **React** + **TypeScript** + **Vite**
- **OpenAI / Anthropic** SDKs for AI vision analysis
- **MCP SDK** (`@modelcontextprotocol/sdk`) for MCP server
