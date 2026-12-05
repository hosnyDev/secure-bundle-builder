// Packages the app for Vercel using the Build Output API
// (https://vercel.com/docs/build-output-api): dist/ becomes static files, and the API
// becomes a single Node function. Run after `vite build` (see vercel.json).

import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const output = join(root, '.vercel', 'output');
const functionDir = join(output, 'functions', 'api.func');

await rm(output, { recursive: true, force: true });

// 1. The built app.
await mkdir(join(output, 'static'), { recursive: true });
await cp(join(root, 'dist'), join(output, 'static'), { recursive: true });

// 2. The API as one ES module.
await build({
  configFile: false,
  root,
  publicDir: false,
  logLevel: 'warn',
  ssr: { noExternal: true, target: 'node' },
  build: {
    ssr: join(root, 'server', 'vercel.js'),
    outDir: functionDir,
    emptyOutDir: true,
    copyPublicDir: false,
    minify: false,
    target: 'node22',
    rollupOptions: { output: { entryFileNames: 'index.mjs', format: 'es' } },
  },
});
await cp(join(root, 'server', 'data', 'catalog.json'), join(functionDir, 'catalog.json'));

// Use the Node version the build runs on, which is the one the Vercel project is set to.
const nodeMajor = process.versions.node.split('.')[0];
await writeFile(
  join(functionDir, '.vc-config.json'),
  JSON.stringify(
    {
      runtime: `nodejs${nodeMajor}.x`,
      handler: 'index.mjs',
      launcherType: 'Nodejs',
      shouldAddHelpers: false,
      supportsResponseStreaming: true,
    },
    null,
    2,
  ),
);

// 3. Routing: hashed assets are cached forever, /api/* goes to the function, real files
//    are served as they are, and every other path gets the single-page app.
await writeFile(
  join(output, 'config.json'),
  JSON.stringify(
    {
      version: 3,
      routes: [
        {
          src: '^/(.*)$',
          headers: {
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
          },
          continue: true,
        },
        {
          src: '^/assets/(.*)$',
          headers: { 'Cache-Control': 'public, max-age=31536000, immutable' },
          continue: true,
        },
        { handle: 'filesystem' },
        { src: '^/api(/.*)?$', dest: '/api' },
        { src: '^/(.*)$', headers: { 'X-Frame-Options': 'DENY' }, dest: '/index.html' },
      ],
    },
    null,
    2,
  ),
);

console.log(`[vercel] wrote ${output} (function runtime nodejs${nodeMajor}.x)`);
