// Request handling for the catalog API (and, with serveStatic, the production build).
//
//   GET /api/catalog  -> the product catalog (server/data/catalog.json)
//   GET /api/health   -> { ok: true }
//
// server/index.js runs it as a normal Node server; server/vercel.js runs it as a
// Vercel function.

import { readFile, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function sendJson(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Content-Type': MIME_TYPES['.json'],
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(JSON.stringify(body));
}

/**
 * Returns a node:http request handler.
 * @param {{ catalogPath: string, distDir: string, serveStatic?: boolean }} options
 */
export function createApp({ catalogPath, distDir, serveStatic = false }) {
  async function handleApi(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { error: 'Method not allowed' }, { Allow: 'GET, HEAD' });
    }
    if (pathname === '/api/health') return sendJson(res, 200, { ok: true });
    if (pathname === '/api/catalog') {
      try {
        // Read on every request so edits to the JSON show up without a restart.
        const raw = await readFile(catalogPath, 'utf8');
        return sendJson(res, 200, JSON.parse(raw));
      } catch (error) {
        console.error('[api] failed to load catalog:', error);
        return sendJson(res, 500, { error: 'Catalog unavailable' });
      }
    }
    return sendJson(res, 404, { error: 'Not found' });
  }

  async function resolveStaticFile(pathname) {
    let decoded;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      return null;
    }
    // Normalise and make sure the resolved path can't escape dist/.
    const candidate = normalize(join(distDir, decoded));
    if (candidate !== distDir && !candidate.startsWith(distDir + sep)) return null;
    try {
      const info = await stat(candidate);
      if (info.isFile()) return candidate;
      if (info.isDirectory()) {
        const index = join(candidate, 'index.html');
        if ((await stat(index)).isFile()) return index;
      }
    } catch {
      // fall through
    }
    return null;
  }

  async function handleStatic(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' });
      return res.end();
    }
    let file = await resolveStaticFile(pathname);
    // SPA fallback: unknown routes without a file extension get index.html.
    if (!file && !extname(pathname)) file = await resolveStaticFile('/index.html');
    if (!file) {
      res.writeHead(404, { 'Content-Type': MIME_TYPES['.txt'] });
      return res.end('Not found');
    }
    const isHashedAsset = file.startsWith(join(distDir, 'assets') + sep);
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': isHashedAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  }

  return async function handle(req, res) {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    try {
      if (pathname.startsWith('/api/')) return await handleApi(req, res, pathname);
      if (serveStatic) return await handleStatic(req, res, pathname);
      sendJson(res, 404, {
        error: 'Not found. The UI is served by Vite in development.',
      });
    } catch (error) {
      console.error('[server] unexpected error:', error);
      if (!res.headersSent) sendJson(res, 500, { error: 'Internal server error' });
      else res.end();
    }
  };
}
