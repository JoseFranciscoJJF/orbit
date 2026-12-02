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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const traceId = generateTraceId();
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const pathname = url.pathname;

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
  },
};

function withHeaders(response: Response, extra: Record<string, string>): Response {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(extra)) headers.set(k, v);
  return new Response(response.body, { status: response.status, headers });
}
