import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import * as fs from 'fs';
import * as path from 'path';
import * as http from 'http';

// Discover the Electron sidecar port from lockfile
function getSidecarUrl(): string {
  const lockPaths = [
    path.join(process.env.APPDATA || '', 'mmobuilder', 'mcp-sidecar.lock'),
    path.join(process.env.HOME || '', '.config', 'mmobuilder', 'mcp-sidecar.lock'),
  ];

  for (const lockPath of lockPaths) {
    try {
      if (fs.existsSync(lockPath)) {
        const data = JSON.parse(fs.readFileSync(lockPath, 'utf-8'));
        return `http://127.0.0.1:${data.port}`;
      }
    } catch {}
  }

  throw new Error('MMO Builder is not running. Start the application first.');
}

function httpGet(urlStr: string): Promise<any> {
  return new Promise((resolve, reject) => {
    http.get(urlStr, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { reject(new Error('Invalid JSON response')); }
      });
    }).on('error', reject);
  });
}

function httpPost(urlStr: string, body: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(body);
    const url = new URL(urlStr);
    const req = http.request({
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(postData) },
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { reject(new Error('Invalid JSON response')); }
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

// Create the MCP server
const server = new McpServer({
  name: 'mmo-builder',
  version: '1.0.0',
});

// Tools

server.tool(
  'get_project_state',
  'Get the current MMO Builder project state including id, image path, grid parameters, collection name, and item count',
  {},
  async () => {
    const baseUrl = getSidecarUrl();
    const state = await httpGet(`${baseUrl}/state`);
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify(state, null, 2),
      }],
    };
  }
);

server.tool(
  'get_all_items',
  'Get all currently defined items in the project',
  {},
  async () => {
    const baseUrl = getSidecarUrl();
    const items = await httpGet(`${baseUrl}/items`);
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify(items, null, 2),
      }],
    };
  }
);

server.tool(
  'get_frame_image',
  'Get a specific frame from the sprite map as base64 image data',
  {
    frameIndex: z.number().describe('The index of the frame to retrieve (0-based)'),
  },
  async ({ frameIndex }) => {
    const baseUrl = getSidecarUrl();
    const data = await httpGet(`${baseUrl}/frame/${frameIndex}`);
    return {
      content: [
        {
          type: 'text' as const,
          text: `Frame ${frameIndex}: ${data.frameWidth}x${data.frameHeight}, columns: ${data.columns}`,
        },
        {
          type: 'image' as const,
          data: data.imageBase64,
          mimeType: 'image/png',
        },
      ],
    };
  }
);

server.tool(
  'update_item',
  'Update or create an item definition for a specific frame in the project',
  {
    frameIndex: z.number().describe('Frame index to update'),
    id: z.string().describe('Item ID (snake_case)'),
    type: z.string().optional().describe('Item type (weapon, armor, etc.)'),
    name: z.string().optional().describe('Display name'),
    race: z.string().optional().describe('Required race'),
    iclass: z.string().optional().describe('Required class'),
    cost: z.string().optional().describe('Gold cost'),
    effect: z.string().optional().describe('Effect description'),
    agil_req: z.string().optional().describe('Agility requirement'),
    str_req: z.string().optional().describe('Strength requirement'),
    dex_req: z.string().optional().describe('Dexterity requirement'),
    int_req: z.string().optional().describe('Intelligence requirement'),
    wis_req: z.string().optional().describe('Wisdom requirement'),
    con_req: z.string().optional().describe('Constitution requirement'),
    cha_req: z.string().optional().describe('Charisma requirement'),
    lvl_req: z.string().optional().describe('Level requirement'),
    socket_count: z.string().optional().describe('Number of sockets (0-3)'),
  },
  async (params) => {
    const baseUrl = getSidecarUrl();

    // Get current state for atlas
    const state = await httpGet(`${baseUrl}/state`);

    const item = {
      id: params.id,
      atlas: state.id || '',
      frameIndex: params.frameIndex,
      type: params.type || '',
      name: params.name || '',
      race: params.race || '',
      iclass: params.iclass || '',
      cost: params.cost || '',
      effect: params.effect || '',
      agil_req: params.agil_req || '',
      str_req: params.str_req || '',
      dex_req: params.dex_req || '',
      int_req: params.int_req || '',
      wis_req: params.wis_req || '',
      con_req: params.con_req || '',
      cha_req: params.cha_req || '',
      lvl_req: params.lvl_req || '',
      socket_count: params.socket_count || '',
    };

    const result = await httpPost(`${baseUrl}/update-item`, item);
    return {
      content: [{
        type: 'text' as const,
        text: result.success
          ? `Successfully updated item for frame ${params.frameIndex}: "${params.name || params.id}"`
          : `Failed to update item: ${JSON.stringify(result)}`,
      }],
    };
  }
);

server.tool(
  'suggest_attributes',
  'Analyze a frame visually and suggest RPG item attributes. Returns the frame image and context for you to analyze.',
  {
    frameIndex: z.number().describe('Frame index to analyze'),
  },
  async ({ frameIndex }) => {
    const baseUrl = getSidecarUrl();
    const [state, frameData, items] = await Promise.all([
      httpGet(`${baseUrl}/state`),
      httpGet(`${baseUrl}/frame/${frameIndex}`),
      httpGet(`${baseUrl}/items`),
    ]);

    const contextLines = (items as any[]).slice(0, 20).map((item: any) =>
      `- Frame #${item.frameIndex}: "${item.name}" (type: ${item.type || 'unset'}, cost: ${item.cost || 'unset'}, lvl_req: ${item.lvl_req || 'unset'})`
    );

    return {
      content: [
        {
          type: 'text' as const,
          text: [
            `Analyze frame ${frameIndex} from "${state.collectionName}" collection (project: "${state.id}").`,
            `Grid: ${state.frameWidth}x${state.frameHeight}, ${state.columns} columns.`,
            '',
            items.length > 0 ? `Existing items for comparison:\n${contextLines.join('\n')}` : 'No other items defined yet.',
            '',
            'Suggest appropriate RPG attributes (id, type, name, race, iclass, cost, effect, stat requirements, socket_count).',
            'Use update_item to save your suggestions.',
          ].join('\n'),
        },
        {
          type: 'image' as const,
          data: frameData.imageBase64,
          mimeType: 'image/png',
        },
      ],
    };
  }
);

// Resources

server.resource(
  'project-state',
  'project://state',
  async (uri) => {
    const baseUrl = getSidecarUrl();
    const state = await httpGet(`${baseUrl}/state`);
    return {
      contents: [{
        uri: uri.href,
        mimeType: 'application/json',
        text: JSON.stringify(state, null, 2),
      }],
    };
  }
);

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
