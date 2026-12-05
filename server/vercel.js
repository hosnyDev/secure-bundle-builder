// Vercel entry: the same request handler as server/index.js, run as a serverless
// function. scripts/build-vercel.js bundles this file and copies catalog.json next to it.

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const here = dirname(fileURLToPath(import.meta.url));

export default createApp({
  catalogPath: join(here, 'catalog.json'),
  distDir: here,
  serveStatic: false,
});
