import { Env } from './env';
import { handleApod } from './routes/apod';
import { handleNeo } from './routes/neo';
import { handleImages } from './routes/images';
import { handleTranslate } from './routes/translate';
import { corsHeaders } from './lib/cors';
import { generateTraceId } from './lib/trace';
import { errorResponse } from './lib/error';
import { logRequest, logProviderError } from './lib/logger';

// Only /translate takes a request body (the text to translate) — every other route is a
// read, GET-only. Gating per-route here keeps the rest of the Worker's GET-only contract
// unchanged rather than loosening it globally.
const POST_ONLY_ROUTES = new Set(['/translate']);

// Runtime-agnostic core: pure Fetch API (Request/Response/URL/Headers), nothing
// Cloudflare-specific — reused as-is by the Vercel Function entry point
// (../api/v1/[...path].ts) so the BFF's actual behaviour (routing, error contract,
// CORS, logging) never forks between deployment targets (ADR-010, orbit-plan.md §41:
// Vercel is the real target, Cloudflare Workers kept only as reference). `pathname` is
// taken as an explicit parameter, not derived from `request.url`, because Vercel's
// function lives under a path prefix (`/api/v1`) that the route-matching below must
// never see — the caller strips it before calling in.
export async function handleOrbitApiRequest(
  request: Request,
  env: Env,
  pathname: string,
): Promise<Response> {
  const traceId = generateTraceId();
  const origin = request.headers.get('Origin');

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  const expectedMethod = POST_ONLY_ROUTES.has(pathname) ? 'POST' : 'GET';
  if (request.method !== expectedMethod) {
    return withHeaders(
      errorResponse(405, 'METHOD_NOT_ALLOWED', 'Method not allowed', `Only ${expectedMethod} is supported for this path`, traceId),
      { ...corsHeaders(origin), 'X-Request-ID': traceId },
    );
  }

  const url = new URL(request.url);
  const start = Date.now();
  let response: Response;
  try {
    if (pathname === '/apod') {
      response = await handleApod(env, url, traceId);
    } else if (pathname.startsWith('/neo')) {
      response = await handleNeo(env, url, pathname, traceId);
    } else if (pathname.startsWith('/images')) {
      response = await handleImages(env, url, pathname, traceId);
    } else if (pathname === '/translate') {
      response = await handleTranslate(env, request, traceId);
    } else {
      response = errorResponse(404, 'NOT_FOUND', 'Not found', `Path ${pathname} not found`, traceId);
    }
  } catch (err: unknown) {
    // Only an unexpected bug in our own routing reaches here — every known provider
    // failure is already caught and normalized inside the handle* functions below.
    logProviderError('router', traceId, err);
    response = errorResponse(500, 'INTERNAL_ERROR', 'Internal error', 'An unexpected error occurred', traceId);
  }

  logRequest({ traceId, method: request.method, pathname, status: response.status, durationMs: Date.now() - start });

  return withHeaders(response, { ...corsHeaders(origin), 'X-Request-ID': traceId });
}

// Cloudflare Worker entry point — kept working as the reference/fallback hosting
// option (orbit-plan.md §41), not the primary deployment target anymore.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleOrbitApiRequest(request, env, new URL(request.url).pathname);
  },
};

function withHeaders(response: Response, extra: Record<string, string>): Response {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(extra)) headers.set(k, v);
  return new Response(response.body, { status: response.status, headers });
}
