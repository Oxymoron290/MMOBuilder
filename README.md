# MMO Builder

An Electron desktop application for building and configuring RPG game worlds. Define classes, races, cities, NPCs, and inventory items — all backed by visual sprite map editors with AI-powered auto-fill. Everything exports to JSON for use in web-based MMO RPGs.

## Features

### Game Configuration
- **Project-first workflow** — Create or open a game config to unlock all editing capabilities
- **World Settings** — Configure world name, currency, starting gold, level cap, and stat cap
- **Classes & Races** — Define character classes and races with descriptions and 15 bonus percentage fields (gold, crit, attack types, defence, loot finding, experience, bartering, etc.)
- **Cities & Districts** — Create cities with banner images, descriptions, ancestral races, and nested districts containing locations (stores, arenas, healers, blacksmiths, taverns, guilds, temples)
- **NPCs** — Full character sheets with name, description, race, class, home city, portrait image, optional sprite map, DND-style stats (level, agility, strength, dexterity, intelligence, wisdom, constitution, charisma), and inventory

### Sprite Map Editor
- **Multi-tab editing** — Open multiple sprite maps simultaneously in separate tabs
- **Sprite Map Loading** — Load PNG sprite maps and configure frame width, height, and column count
- **Visual Frame Grid** — Canvas-based clickable grid with hover tooltips, selection highlighting, and right-click context menu
- **Item Editor** — Full attribute editor per frame with category-specific fields:
  - **Weapons** — Damage 1 & 2, level requirement
  - **Armor** — Defence, HP Bonus, Defence Requirement, level requirement
  - **Shared** — ID, name, type, tier, weight, cost, race/class dropdowns (populated from game config), stat requirements (strength, agility, dexterity, intelligence, wisdom, constitution, charisma), socket count
- **Copy/Paste** — Right-click to copy frame data and paste onto other frames
- **Draft System** — Unsaved edits preserved as drafts when switching between frames

### AI Integration
- **AI Auto-fill** — Use OpenAI or Anthropic vision models to suggest item attributes based on visual appearance
- **Per-frame analysis** — Extracts individual frames and sends to AI for context-aware suggestions

### MCP Server
- **External AI access** — Expose project data to AI clients (Claude Desktop, Copilot, etc.)
- **Bidirectional** — Read project state and write item attributes from external tools

### Export
- **JSON Export** — Save all configurations in clean JSON format with empty field omission
- **Filename-only paths** — Image references stored as filenames, resolved relative to the config directory
- **Auto-copy assets** — Sprite map PNGs and images automatically copied to the project directory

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

## Example Game Config Output

```json
{
  "worldName": "Aethermoor",
  "currencyName": "Gold",
  "startingGold": 100,
  "levelCap": 50,
  "classes": [
    {
      "name": "Warrior",
      "description": "A mighty frontline fighter",
      "bonuses": { "attack_sword": 10, "hp": 5, "defence_heavy": 8 }
    }
  ],
  "races": [
    {
      "name": "Elf",
      "description": "Graceful and agile",
      "bonuses": { "agility": 5, "range": 10 }
    }
  ],
  "cities": [
    {
      "name": "Ironhold",
      "description": "A fortress city built into the mountains",
      "ancestralRaces": ["Dwarf"],
      "districts": [
        {
          "name": "Market Quarter",
          "locations": [
            { "name": "Iron Forge", "type": "blacksmith", "npcId": "Durgan" }
          ]
        }
      ]
    }
  ],
  "npcs": [
    {
      "name": "Durgan",
      "description": "Master blacksmith of Ironhold",
      "race": "Dwarf",
      "class": "Warrior",
      "homeCityName": "Ironhold",
      "level": 25,
      "strength": 18,
      "constitution": 16
    }
  ],
  "inventoryItems": [
    { "name": "swords", "fileName": "swords.png", "category": "weapon", "configFile": "swords.json" }
  ]
}
```

## Example Sprite Map Output

```json
{
  "id": "swords_v1",
  "image": "Sword_Items.png",
  "frameWidth": 64,
  "frameHeight": 64,
  "columns": 20,
  "items": [
    {
      "id": "iron_sword",
      "atlas": "swords_v1",
      "frameIndex": 12,
      "type": "longsword",
      "tier": "common",
      "name": "Iron Sword",
      "cost": "150",
      "damage1": "8",
      "damage2": "14",
      "str_req": "10",
      "lvl_req": "3"
    }
  ]
}
```

## Tech Stack

- **Electron** + **React 19** + **TypeScript** + **Vite**
- **OpenAI / Anthropic** SDKs for AI vision analysis
- **MCP SDK** (`@modelcontextprotocol/sdk`) for MCP server
