import { Env } from '../env';
import { fetchNeoFeed, fetchNeoById } from '../nasa/nasa-neo.client';
import { errorResponse } from '../lib/error';
import { logProviderError } from '../lib/logger';

export async function handleNeo(
  env: Env,
  url: URL,
  pathname: string,
  traceId: string,
): Promise<Response> {
  try {
    if (pathname === '/neo/feed' || pathname === '/neo/approaches') {
      const start = url.searchParams.get('start');
      const end = url.searchParams.get('end');
      if (!start || !end) {
        return errorResponse(400, 'MISSING_PARAMS', 'Missing parameters', 'start and end query params are required', traceId);
      }
      const feed = await fetchNeoFeed(env, start, end);
      return new Response(JSON.stringify(feed), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=900, s-maxage=900',
        },
      });
    }

    const idMatch = pathname.match(/^\/neo\/([^/]+)$/);
    if (idMatch) {
      const neo = await fetchNeoById(env, idMatch[1]);
      return new Response(JSON.stringify(neo), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
      });
    }

    return errorResponse(404, 'NOT_FOUND', 'Not found', `Unknown NEO path: ${pathname}`, traceId);
  } catch (err: unknown) {
    logProviderError('nasa-neo', traceId, err);
    const status = (err as { status?: number }).status;
    if (status === 429) return errorResponse(429, 'PROVIDER_RATE_LIMITED', 'Rate limited', 'NASA API rate limit exceeded', traceId);
    if (status === 404) return errorResponse(404, 'PROVIDER_NOT_FOUND', 'Not found', 'NEO not found', traceId);
    return errorResponse(503, 'PROVIDER_UNAVAILABLE', 'Provider unavailable', 'NASA NeoWs is currently unavailable', traceId);
  }
}
