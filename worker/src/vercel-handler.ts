import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleOrbitApiRequest } from './index';
import type { Env } from './env';

// Source for the Vercel Function entry point (api/v1/index.js, generated — see
// scripts/bundle-vercel-api.mjs). Lives in worker/src/, not under api/, so it reuses
// handleOrbitApiRequest()/Env via a normal same-package relative import instead of
// reaching across package boundaries — the cross-package import is exactly what Vercel's
// Node.js function builder failed to resolve at runtime (verified live, 2026-12-02:
// "Cannot find module '/var/task/worker/src/index'" — the builder transpiles api/*.ts
// in place rather than bundling sibling imports, so a file outside api/ never physically
// existed as compiled JS at the deployed path). esbuild pre-bundles this file (and index.ts/
// env.ts inlined into it) into a single, import-free api/v1/index.js before Vercel's own
// build step ever looks at /api — removing the question of how the builder would have
// handled it.
//
// Reuses the exact same routing/error-contract/CORS/logging logic as the Cloudflare
// Worker (kept as reference, worker/src/index.ts default export) via
// handleOrbitApiRequest() — this file only adapts what differs by platform:
// environment variable access (process.env, not a bound `env` object), stripping this
// function's own URL prefix (/api/v1) before route matching (worker/src/routes/*.ts match
// bare paths like "/apod", never "/api/v1/apod"), and the request/response shape itself.
//
// Verified live (2026-12-02): a plain (non-Next.js) /api/*.ts Vercel Node.js Function
// hands the handler a real Node `IncomingMessage` — not a Fetch API `Request` — even
// though TypeScript happily let it be typed as one (`request.url` is a relative
// request-line, `request.headers.get` doesn't exist, both failed at runtime, each
// confirmed one at a time against a real deployment, not guessed). Converting to a real
// `Request`/`Response` here, once, keeps handleOrbitApiRequest() itself — and the
// Cloudflare Worker path — honestly Fetch-API-only.
export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const env: Env = {
    NASA_API_KEY: process.env.NASA_API_KEY ?? '',
    TRANSLATOR_EMAIL: process.env.TRANSLATOR_EMAIL,
  };

  const host = req.headers.host ?? 'localhost';
  const absoluteUrl = new URL(req.url ?? '/', `https://${host}`);
  const pathname = absoluteUrl.pathname.replace(/^\/api\/v1/, '') || '/';

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(', '));
  }

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const request = new Request(absoluteUrl, {
    method: req.method,
    headers,
    // Node's IncomingMessage is itself a readable stream — Request accepts it directly
    // as a body source on the Node.js runtime.
    body: hasBody ? (req as unknown as BodyInit) : undefined,
    duplex: hasBody ? 'half' : undefined,
  } as RequestInit);

  const response = await handleOrbitApiRequest(request, env, pathname);

  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  const buffer = Buffer.from(await response.arrayBuffer());
  res.end(buffer);
}
