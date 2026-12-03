// Angular SSR entry point for Vercel. Verified live (2026-12-02): Vercel's "angular"
// framework preset detects and builds the project (ng build) but does NOT automatically
// wire @angular/ssr's server.mjs as a Function — a direct deploy 404'd every app route,
// falling back to a plain SPA-style "/(.*) -> /index.html" rewrite that this project's
// hybrid rendering strategy doesn't produce for every route. This file + vercel.json's
// catch-all rewrite are the documented, necessary manual step for Angular CLI's default
// SSR scaffold (createNodeRequestHandler/reqHandler, src/server.ts) — not optional.
//
// dist/orbit/server/server.mjs is dynamically imported (not statically), so Vercel's
// dependency tracer (@vercel/nft) can't see it to bundle it automatically — vercel.json's
// `functions["api/index.ts"].includeFiles` ships it explicitly.
import type { IncomingMessage, ServerResponse } from 'node:http';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  // @ts-expect-error -- build artifact, only exists after `ng build` (dist/orbit/server/).
  const { reqHandler } = await import('../dist/orbit/server/server.mjs');
  return reqHandler(req, res);
}
