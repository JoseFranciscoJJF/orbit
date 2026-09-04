import { Env } from './env';
import { handleApod } from './routes/apod';
import { handleNeo } from './routes/neo';
import { corsHeaders } from './lib/cors';
import { generateTraceId } from './lib/trace';
import { errorResponse } from './lib/error';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const traceId = generateTraceId();
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const pathname = url.pathname;

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method !== 'GET') {
      return withHeaders(
        errorResponse(405, 'METHOD_NOT_ALLOWED', 'Method not allowed', 'Only GET is supported', traceId),
        { ...corsHeaders(origin), 'X-Request-ID': traceId },
      );
    }

    let response: Response;
    try {
      if (pathname === '/apod') {
        response = await handleApod(env, url, traceId);
      } else if (pathname.startsWith('/neo')) {
        response = await handleNeo(env, url, pathname, traceId);
      } else {
        response = errorResponse(404, 'NOT_FOUND', 'Not found', `Path ${pathname} not found`, traceId);
      }
    } catch {
      response = errorResponse(500, 'INTERNAL_ERROR', 'Internal error', 'An unexpected error occurred', traceId);
    }

    return withHeaders(response, { ...corsHeaders(origin), 'X-Request-ID': traceId });
  },
};

function withHeaders(response: Response, extra: Record<string, string>): Response {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(extra)) headers.set(k, v);
  return new Response(response.body, { status: response.status, headers });
}
