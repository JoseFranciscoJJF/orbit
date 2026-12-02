import { Env } from '../env';
import { searchImagesByTopic, getFullImageUrl } from '../nasa/nasa-image-library.client';
import { IMAGE_TOPIC_QUERIES, isKnownTopic } from '../nasa/image-topic-queries';
import { errorResponse } from '../lib/error';
import { logProviderError } from '../lib/logger';

export async function handleImages(
  env: Env,
  url: URL,
  pathname: string,
  traceId: string,
): Promise<Response> {
  try {
    if (pathname === '/images') {
      const topic = url.searchParams.get('topic');
      if (!topic || !isKnownTopic(topic)) {
        return errorResponse(400, 'INVALID_TOPIC', 'Invalid topic', `Unknown topic: ${topic ?? '(missing)'}`, traceId);
      }
      const page = Number(url.searchParams.get('page') ?? '1') || 1;
      const result = await searchImagesByTopic(env, IMAGE_TOPIC_QUERIES[topic], page);
      return new Response(JSON.stringify(result), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
      });
    }

    const assetMatch = pathname.match(/^\/images\/([^/]+)\/asset$/);
    if (assetMatch) {
      const fullImageUrl = await getFullImageUrl(env, assetMatch[1]);
      return new Response(JSON.stringify({ fullImageUrl }), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
      });
    }

    return errorResponse(404, 'NOT_FOUND', 'Not found', `Unknown images path: ${pathname}`, traceId);
  } catch (err: unknown) {
    logProviderError('nasa-image-library', traceId, err);
    const status = (err as { status?: number }).status;
    if (status === 429) return errorResponse(429, 'PROVIDER_RATE_LIMITED', 'Rate limited', 'NASA Image Library rate limit exceeded', traceId);
    if (status === 404) return errorResponse(404, 'PROVIDER_NOT_FOUND', 'Not found', 'No asset found for this image', traceId);
    return errorResponse(503, 'PROVIDER_UNAVAILABLE', 'Provider unavailable', 'NASA Image Library is currently unavailable', traceId);
  }
}
