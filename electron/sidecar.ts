import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import { app } from 'electron';

export interface SidecarState {
  project: {
    id: string;
    image: string;
    frameWidth: number;
    frameHeight: number;
    columns: number;
    collectionName: string;
    items: any[];
  } | null;
  imagePath: string | null;
}

let state: SidecarState = { project: null, imagePath: null };
let server: http.Server | null = null;
let sidecarPort: number | null = null;

const lockfilePath = () => path.join(app.getPath('userData'), 'mcp-sidecar.lock');

export function updateSidecarState(newState: Partial<SidecarState>) {
  state = { ...state, ...newState };
}

function extractFrameBuffer(
  imagePath: string,
  frameIndex: number,
  frameWidth: number,
  frameHeight: number,
  columns: number
): string {
  // Return full image as base64 — MCP server will handle extraction or pass to AI
  const buffer = fs.readFileSync(imagePath);
  return buffer.toString('base64');
}

function handleRequest(req: http.IncomingMessage, res: http.ServerResponse) {
  // CORS and localhost-only
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', 'http://localhost');

  const url = new URL(req.url || '/', `http://localhost`);

  if (req.method === 'GET' && url.pathname === '/state') {
    res.end(JSON.stringify(state.project || {}));
    return;
  }

  if (req.method === 'GET' && url.pathname.startsWith('/frame/')) {
    const frameIndex = parseInt(url.pathname.split('/')[2], 10);
    if (isNaN(frameIndex) || !state.project || !state.imagePath) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Invalid frame index or no project loaded' }));
      return;
    }
    const base64 = extractFrameBuffer(
      state.imagePath,
      frameIndex,
      state.project.frameWidth,
      state.project.frameHeight,
      state.project.columns
    );
    res.end(JSON.stringify({
      frameIndex,
      imageBase64: base64,
      frameWidth: state.project.frameWidth,
      frameHeight: state.project.frameHeight,
      columns: state.project.columns,
    }));
    return;
  }

  if (req.method === 'GET' && url.pathname === '/items') {
    res.end(JSON.stringify(state.project?.items || []));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/update-item') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const item = JSON.parse(body);
        if (state.project) {
          const idx = state.project.items.findIndex((i: any) => i.frameIndex === item.frameIndex);
          if (idx >= 0) {
            state.project.items[idx] = item;
          } else {
            state.project.items.push(item);
          }
        }
        res.end(JSON.stringify({ success: true }));
      } catch (err) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: 'Not found' }));
}

export function startSidecar(): Promise<number> {
  return new Promise((resolve, reject) => {
    server = http.createServer(handleRequest);
    // Listen on random port, localhost only
    server.listen(0, '127.0.0.1', () => {
      const addr = server!.address();
      if (addr && typeof addr === 'object') {
        sidecarPort = addr.port;
        // Write lockfile for MCP server discovery
        fs.writeFileSync(lockfilePath(), JSON.stringify({ port: sidecarPort, pid: process.pid }), 'utf-8');
        console.log(`MCP sidecar running on http://127.0.0.1:${sidecarPort}`);
        resolve(sidecarPort);
      } else {
        reject(new Error('Failed to get sidecar port'));
      }
    });
    server.on('error', reject);
  });
}

export function stopSidecar() {
  if (server) {
    server.close();
    server = null;
  }
  try {
    fs.unlinkSync(lockfilePath());
  } catch {}
  sidecarPort = null;
}

export function getSidecarPort(): number | null {
  return sidecarPort;
}
