// Pre-bundles worker/src/vercel-handler.ts (+ its same-package imports, index.ts/env.ts/
// routes/lib/nasa clients — all inlined) into a single, import-free api/v1/index.js.
// Run as part of `npm run build` (package.json), i.e. before Vercel's own build step
// looks at /api — see worker/src/vercel-handler.ts for why this exists.
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';

mkdirSync('api/v1', { recursive: true });

await build({
  entryPoints: ['worker/src/vercel-handler.ts'],
  outfile: 'api/v1/index.js',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  // Fetch API globals (Request/Response/URL/Headers/fetch) are typed via
  // @cloudflare/workers-types in worker/'s own tsconfig but are plain runtime globals on
  // both Cloudflare Workers and Vercel's Node.js functions — esbuild only strips types,
  // it doesn't need those ambient declarations to bundle the JavaScript.
  logLevel: 'info',
});
