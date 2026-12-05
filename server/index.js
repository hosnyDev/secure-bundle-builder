// Tiny zero-dependency API + static server.
//
//   GET /api/catalog  -> the product catalog (server/data/catalog.json)
//   GET /api/health   -> { ok: true }
//
// With --serve-static (used by `npm start`) it also serves the production
// build in dist/ with an SPA fallback, so the whole app runs from one process.

import { createServer } from 'node:http';
import { stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const DIST_DIR = join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 3001;
const SERVE_STATIC = process.argv.includes('--serve-static');

const server = createServer(
  createApp({
    catalogPath: join(ROOT, 'server', 'data', 'catalog.json'),
    distDir: DIST_DIR,
    serveStatic: SERVE_STATIC,
  }),
);
server.listen(PORT, () => {
  const mode = SERVE_STATIC ? 'app + API' : 'API';
  console.log(`[server] ${mode} listening on http://localhost:${PORT}`);
  if (SERVE_STATIC) {
    stat(join(DIST_DIR, 'index.html')).catch(() =>
      console.warn('[server] dist/ not found. Run `npm run build` first.'),
    );
  }
});
